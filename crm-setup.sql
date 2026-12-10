-- RenMotor 私人 CRM：先建立 Supabase Auth 管理員，再把下方 UUID 換成該使用者的 User UID。
-- 請使用獨立專案，或確認既有專案的權限設定。不要將任何客戶資料或密碼放到 GitHub。
begin;
create table if not exists public.renmotor_crm_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.renmotor_crm_admins enable row level security;
revoke all on public.renmotor_crm_admins from public, anon, authenticated;

-- 唯一需要修改的地方：貼上 Authentication > Users 的 User UID（不是 email）。
insert into public.renmotor_crm_admins(user_id)
values ('REPLACE_WITH_ADMIN_USER_UUID'::uuid)
on conflict do nothing;

create or replace function public.renmotor_is_crm_admin()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.renmotor_crm_admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.renmotor_is_crm_admin() from public, anon, authenticated;
grant execute on function public.renmotor_is_crm_admin() to authenticated;

create table if not exists public.renmotor_crm_leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  inquiry_date date not null default ((now() at time zone 'Asia/Taipei')::date),
  customer_code text not null check (char_length(customer_code) between 1 and 80),
  vehicle text not null check (char_length(vehicle) between 1 and 200),
  stock_number text not null default '' check (char_length(stock_number) <= 50),
  store text not null check (char_length(store) between 1 and 80),
  source text not null default '阿人車庫-業務阿人介紹' check (char_length(source) <= 100),
  status text not null default '詢問中' check (status in ('詢問中','已預約','已到店','已簽約','已成交','未成交')),
  sale_date date,
  recognition text not null default '待核對' check (recognition in ('待核對','已認列','未認列')),
  recognized_date date,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  constraint renmotor_crm_recognition_valid check (
    (recognition = '已認列' and status = '已成交' and recognized_date is not null and sale_date is not null)
    or (recognition <> '已認列' and recognized_date is null)
  )
);
alter table public.renmotor_crm_leads enable row level security;
revoke all on public.renmotor_crm_leads from public, anon, authenticated;
grant select, insert, update, delete on public.renmotor_crm_leads to authenticated;
drop policy if exists renmotor_crm_owner_only on public.renmotor_crm_leads;
create policy renmotor_crm_owner_only on public.renmotor_crm_leads
for all to authenticated
using ((select auth.uid()) = owner_id and (select public.renmotor_is_crm_admin()))
with check ((select auth.uid()) = owner_id and (select public.renmotor_is_crm_admin()));
create index if not exists renmotor_crm_owner_date_idx on public.renmotor_crm_leads(owner_id,inquiry_date desc);
commit;
