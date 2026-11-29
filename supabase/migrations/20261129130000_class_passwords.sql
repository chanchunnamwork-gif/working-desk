-- =====================================================================
-- 第 5 步：班別密碼
-- 密碼只經 set_class_password 設定：在資料庫內用 bcrypt 加密，只存雜湊值
-- 網站不能直接讀取或修改 password_hash
-- 可以重複執行
-- =====================================================================

-- 班別是否已設定密碼（自動計算，網站不用讀取雜湊值）
alter table public.classes
  add column if not exists has_password boolean
  generated always as (password_hash is not null) stored;

-- 網站（已登入的老師）只可讀寫班別的以下欄位
revoke select, insert, update on public.classes from authenticated;
grant select (id, name, has_password, password_version, is_visible, sort_order, created_at)
  on public.classes to authenticated;
grant insert (name, is_visible, sort_order) on public.classes to authenticated;
grant update (name, is_visible, sort_order) on public.classes to authenticated;

-- 設定或重設班別密碼；同時令所有已記住的裝置要重新輸入
create or replace function public.set_class_password(p_class_id uuid, p_password text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception '沒有權限' using errcode = '42501';
  end if;
  if p_password is null or length(trim(p_password)) < 6 then
    raise exception '密碼最少要 6 個字' using errcode = '22023';
  end if;
  update public.classes
     set password_hash = extensions.crypt(trim(p_password), extensions.gen_salt('bf', 10)),
         password_version = password_version + 1
   where id = p_class_id;
  if not found then
    raise exception '找不到這個班別' using errcode = 'P0002';
  end if;
end;
$$;
revoke execute on function public.set_class_password(uuid, text) from public, anon;
grant execute on function public.set_class_password(uuid, text) to authenticated;

-- 檢查結果：應見到 has_password 欄位和 set_class_password 函數
select 'has_password 欄位' as item,
       exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'classes'
                 and column_name = 'has_password') as ok
union all
select 'set_class_password 函數',
       exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
               where n.nspname = 'public' and p.proname = 'set_class_password');
