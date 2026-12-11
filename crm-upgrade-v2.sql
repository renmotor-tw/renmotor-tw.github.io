-- RenMotor CRM v2: run in RenMotor-CRM SQL Editor as postgres.
-- Existing cases, RLS and admin authorization are preserved.
begin;
lock table public.renmotor_crm_leads in share row exclusive mode;
alter table public.renmotor_crm_leads
  add column if not exists line_identifier text not null default '' check (char_length(line_identifier) <= 100),
  add column if not exists customer_area text not null default '' check (char_length(customer_area) <= 100),
  add column if not exists paid_date date,
  add column if not exists paid_amount integer check (paid_amount between 0 and 10000000),
  add column if not exists line_chat_url text not null default '' check (char_length(line_chat_url) <= 2048 and (line_chat_url = '' or line_chat_url ~ '^https://(chat[.]line[.]biz|manager[.]line[.]biz)(/|$)'));
alter table public.renmotor_crm_leads drop constraint if exists renmotor_crm_payment_valid;
alter table public.renmotor_crm_leads add constraint renmotor_crm_payment_valid check (
  (paid_date is null and paid_amount is null)
  or (recognition = '已認列' and status = '已成交' and paid_date is not null)
);
create sequence if not exists public.renmotor_crm_code_seq;
select setval('public.renmotor_crm_code_seq',
  greatest(
    (select last_value + case when is_called then 1 else 0 end from public.renmotor_crm_code_seq),
    coalesce((select max(substring(customer_code from 5)::bigint) + 1
      from public.renmotor_crm_leads where customer_code ~ '^REN-[0-9]{1,12}$'), 1)
  ), false);
revoke all on sequence public.renmotor_crm_code_seq from public, anon, authenticated;
grant usage on sequence public.renmotor_crm_code_seq to authenticated;
create or replace function public.renmotor_next_customer_code()
returns text language plpgsql volatile security invoker set search_path = ''
as $$
declare n text;
begin
  n := nextval('public.renmotor_crm_code_seq'::regclass)::text;
  return 'REN-' || lpad(n, greatest(4, length(n)), '0');
end;
$$;
revoke all on function public.renmotor_next_customer_code() from public, anon, authenticated;
grant execute on function public.renmotor_next_customer_code() to authenticated;
alter table public.renmotor_crm_leads alter column customer_code set default public.renmotor_next_customer_code();
notify pgrst, 'reload schema';
commit;
