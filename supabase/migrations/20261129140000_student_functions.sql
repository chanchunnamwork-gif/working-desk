-- =====================================================================
-- 第 6 步：學生區用的資料庫函數
-- 只有伺服器（Edge Function，用 service_role）可以呼叫；網站和學生不能直接呼叫
-- 可以重複執行
-- =====================================================================

-- 輸入密碼紀錄：另外記下網絡（IP）的雜湊值，用於整個網絡的上限
alter table public.login_attempts add column if not exists ip_hash text;
create index if not exists login_attempts_ip_idx on public.login_attempts(ip_hash, attempted_at);

-- 學生首頁：列出可進入的班別（未隱藏、已設定密碼）
create or replace function public.student_classes()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by sort_order, created_at), '[]'::jsonb)
  from public.classes
  where is_visible and password_hash is not null;
$$;

-- 學生輸入密碼：先檢查是否被暫停，再核對密碼，並記錄結果
--   p_source_hash：這部機在這個網絡的雜湊值；p_ip_hash：網絡的雜湊值（都不是原本的 IP）
create or replace function public.student_login(
  p_class_id uuid,
  p_password text,
  p_source_hash text,
  p_ip_hash text,
  p_max_failures integer,
  p_lock_minutes integer,
  p_ip_max_failures integer
)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_lock interval := make_interval(mins => p_lock_minutes);
  v_last_success timestamptz;
  v_failures integer;
  v_last_failure timestamptz;
  v_ip_failures integer;
  v_ip_last timestamptz;
  v_class record;
begin
  -- 1. 這部機：上次成功之後連續輸錯的次數
  select max(attempted_at) into v_last_success
    from public.login_attempts
   where source_hash = p_source_hash and success;

  select count(*), max(attempted_at) into v_failures, v_last_failure
    from public.login_attempts
   where source_hash = p_source_hash and not success
     and attempted_at > coalesce(v_last_success, '-infinity'::timestamptz)
     and attempted_at > now() - interval '24 hours';

  if v_failures >= p_max_failures and v_last_failure > now() - v_lock then
    return jsonb_build_object(
      'status', 'locked',
      'retry_after_seconds', ceil(extract(epoch from (v_last_failure + v_lock - now())))::integer);
  end if;

  -- 2. 整個網絡（例如學校 Wi-Fi）：短時間內輸錯太多次
  select count(*), max(attempted_at) into v_ip_failures, v_ip_last
    from public.login_attempts
   where ip_hash = p_ip_hash and not success and attempted_at > now() - v_lock;

  if v_ip_failures >= p_ip_max_failures then
    return jsonb_build_object(
      'status', 'locked',
      'retry_after_seconds', ceil(extract(epoch from (v_ip_last + v_lock - now())))::integer);
  end if;

  -- 3. 班別必須存在、未隱藏、已設定密碼
  select id, name, password_hash, password_version into v_class
    from public.classes
   where id = p_class_id and is_visible and password_hash is not null;
  if not found then
    return jsonb_build_object('status', 'no_class');
  end if;

  -- 4. 核對密碼（bcrypt）
  if v_class.password_hash = extensions.crypt(trim(coalesce(p_password, '')), v_class.password_hash) then
    insert into public.login_attempts (source_hash, ip_hash, class_id, success)
    values (p_source_hash, p_ip_hash, p_class_id, true);
    return jsonb_build_object(
      'status', 'ok',
      'class_id', v_class.id,
      'name', v_class.name,
      'password_version', v_class.password_version);
  end if;

  insert into public.login_attempts (source_hash, ip_hash, class_id, success)
  values (p_source_hash, p_ip_hash, p_class_id, false);
  return jsonb_build_object(
    'status', 'wrong',
    'remaining', greatest(p_max_failures - v_failures - 1, 0));
end;
$$;

-- 學生班別頁面：班別、課題和檔案（通行證已由 Edge Function 核對簽名）
create or replace function public.student_class_view(p_class_id uuid, p_password_version integer)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_class record;
begin
  select id, name into v_class
    from public.classes
   where id = p_class_id and is_visible and password_hash is not null
     and password_version = p_password_version;
  if not found then
    return jsonb_build_object('status', 'expired');
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'class', jsonb_build_object('id', v_class.id, 'name', v_class.name),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name) order by t.sort_order, t.created_at)
        from public.topics t
       where t.class_id = p_class_id), '[]'::jsonb),
    'materials', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', m.id,
               'topic_id', mp.topic_id,
               'title', m.title,
               'type', m.type,
               'created_at', m.created_at,
               'release_at', m.release_at,
               'released', (m.release_at is null or m.release_at <= now()),
               'file_name', case when m.release_at is null or m.release_at <= now() then m.file_name end,
               'mime_type', case when m.release_at is null or m.release_at <= now() then m.mime_type end,
               'size_bytes', case when m.release_at is null or m.release_at <= now() then m.size_bytes end
             ) order by m.created_at)
        from public.material_placements mp
        join public.materials m on m.id = mp.material_id
       where mp.class_id = p_class_id and m.is_visible), '[]'::jsonb)
  );
end;
$$;

-- 學生下載前的檢查：檔案必須在這個班別、未隱藏、已到公開時間
create or replace function public.student_material_file(
  p_class_id uuid,
  p_password_version integer,
  p_material_id uuid
)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_material record;
begin
  perform 1 from public.classes
   where id = p_class_id and is_visible and password_hash is not null
     and password_version = p_password_version;
  if not found then
    return jsonb_build_object('status', 'expired');
  end if;

  select m.storage_path, m.file_name, m.release_at into v_material
    from public.materials m
    join public.material_placements mp on mp.material_id = m.id and mp.class_id = p_class_id
   where m.id = p_material_id and m.is_visible;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  if v_material.release_at is not null and v_material.release_at > now() then
    return jsonb_build_object('status', 'not_released', 'release_at', v_material.release_at);
  end if;

  return jsonb_build_object(
    'status', 'ok',
    'storage_path', v_material.storage_path,
    'file_name', v_material.file_name);
end;
$$;

-- 老師預覽：確認某個帳戶是否管理員（與 is_admin 相同的條件）
create or replace function public.is_admin_user(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join public.admins a on a.email = lower(u.email)
    where u.id = p_user_id
      and u.email_confirmed_at is not null
      and exists (
        select 1 from auth.identities i
        where i.user_id = u.id and i.provider = 'google'
      )
  );
$$;

-- 老師預覽：班別目前的密碼版本（班別必須未隱藏、已設定密碼）
create or replace function public.class_password_version(p_class_id uuid)
returns integer
language sql stable security definer set search_path = '' as $$
  select password_version from public.classes
   where id = p_class_id and is_visible and password_hash is not null;
$$;

-- 以上函數只准伺服器（service_role）呼叫
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.student_classes()',
    'public.student_login(uuid, text, text, text, integer, integer, integer)',
    'public.student_class_view(uuid, integer)',
    'public.student_material_file(uuid, integer, uuid)',
    'public.is_admin_user(uuid)',
    'public.class_password_version(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

-- 檢查結果：應見到 6 個函數
select p.proname as function_name
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('student_classes', 'student_login', 'student_class_view',
                    'student_material_file', 'is_admin_user', 'class_password_version')
order by 1;
