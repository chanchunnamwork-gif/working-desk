-- =====================================================================
-- 第 3 步：資料表、安全規則（Row Level Security）、私人檔案櫃
-- 在 Supabase 的 SQL Editor 貼上並按 Run。可以重複執行，不會重複建立。
-- （管理員電郵不寫在這個檔案，避免放上 GitHub；另外單獨加入。）
-- =====================================================================

-- 1. 管理員白名單：只有這裏的電郵可進入教師區
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);

-- 2. 班別
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  password_hash text,                          -- 只存雜湊值（bcrypt），沒有密碼原文
  password_version integer not null default 1, -- 改密碼時加一，令舊的「記住密碼」失效
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. 課題（每個班別自己的課題）
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, class_id)
);
create index if not exists topics_class_id_idx on public.topics(class_id);

-- 4. 檔案
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null default 'note' check (type in ('note', 'answer', 'other')),
  storage_path text not null unique,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  release_at timestamptz,                      -- 留空代表立即公開
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. 一個檔案放在哪些班別和課題（同一檔案可放到多個班別）
create table if not exists public.material_placements (
  material_id uuid not null references public.materials(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  topic_id uuid not null,
  primary key (material_id, class_id),
  -- 課題必須屬於同一個班別
  foreign key (topic_id, class_id) references public.topics(id, class_id) on delete cascade
);
create index if not exists material_placements_class_idx on public.material_placements(class_id, topic_id);

-- 6. 輸入密碼紀錄：限制輸錯次數；只存來源的雜湊值，24 小時後自動刪除
create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  source_hash text not null,
  class_id uuid references public.classes(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  success boolean not null
);
create index if not exists login_attempts_lookup_idx
  on public.login_attempts(source_hash, class_id, attempted_at);

-- 檔案資料更新時，自動記下更新時間
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists materials_set_updated_at on public.materials;
create trigger materials_set_updated_at before update on public.materials
  for each row execute function public.set_updated_at();

-- 判斷目前登入的人是否管理員：
-- 電郵在白名單內、電郵已驗證、並且是用 Google 登入
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join public.admins a on a.email = lower(u.email)
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and exists (
        select 1 from auth.identities i
        where i.user_id = u.id and i.provider = 'google'
      )
  );
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 安全規則：全部資料表開啟 Row Level Security
-- 未登入的人（學生）完全不能直接讀取；學生只經 Edge Functions 取得資料
-- ---------------------------------------------------------------------
alter table public.admins              enable row level security;
alter table public.classes             enable row level security;
alter table public.topics              enable row level security;
alter table public.materials           enable row level security;
alter table public.material_placements enable row level security;
alter table public.login_attempts      enable row level security;

revoke all on public.admins, public.classes, public.topics, public.materials,
  public.material_placements, public.login_attempts from anon;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.classes, public.topics,
  public.materials, public.material_placements to authenticated;
grant all on public.admins, public.classes, public.topics, public.materials,
  public.material_placements, public.login_attempts to service_role;

drop policy if exists "admin read" on public.admins;
create policy "admin read" on public.admins
  for select to authenticated using (public.is_admin());

drop policy if exists "admin full access" on public.classes;
create policy "admin full access" on public.classes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access" on public.topics;
create policy "admin full access" on public.topics
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access" on public.materials;
create policy "admin full access" on public.materials
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin full access" on public.material_placements;
create policy "admin full access" on public.material_placements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- login_attempts 沒有任何規則：只有伺服器（Edge Functions）可以讀寫

-- ---------------------------------------------------------------------
-- 私人檔案櫃（Storage bucket）：不公開，每個檔案最大 50 MB
-- 只有管理員可以上載、修改、刪除；學生只能經有時限的連結下載
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('materials', 'materials', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "admin manage material files" on storage.objects;
create policy "admin manage material files" on storage.objects
  for all to authenticated
  using (bucket_id = 'materials' and public.is_admin())
  with check (bucket_id = 'materials' and public.is_admin());

-- ---------------------------------------------------------------------
-- 每小時自動刪除超過 24 小時的密碼輸入紀錄
-- ---------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.schedule(
  'purge-old-login-attempts',
  '15 * * * *',
  $$delete from public.login_attempts where attempted_at < now() - interval '24 hours'$$
);

-- ---------------------------------------------------------------------
-- 檢查結果：應見到 6 個資料表，rls_on 全部是 true
-- ---------------------------------------------------------------------
select c.relname as table_name, c.relrowsecurity as rls_on
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;
