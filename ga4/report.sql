create table public.renmotor_ga4_daily (
  report_date date primary key,
  snapshot jsonb not null,
  received_at timestamptz not null default now()
);
alter table public.renmotor_ga4_daily enable row level security;
revoke all on public.renmotor_ga4_daily from public, anon, authenticated;
grant select on public.renmotor_ga4_daily to authenticated;
create policy ga4_admin_read on public.renmotor_ga4_daily for select to authenticated
using ((select public.renmotor_is_crm_admin()) and (select auth.jwt()->>'aal')='aal2');

create table public.renmotor_ga4_writer (singleton boolean primary key check(singleton), fingerprint text not null check(fingerprint ~ '^[0-9a-f]{64}$'));
alter table public.renmotor_ga4_writer enable row level security;
revoke all on public.renmotor_ga4_writer from public, anon, authenticated;

create function public.renmotor_pair_ga4(fingerprint_input text) returns void language plpgsql security definer set search_path='' as $$
begin
  if public.renmotor_is_crm_admin() is not true or (auth.jwt()->>'aal') is distinct from 'aal2' then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  insert into public.renmotor_ga4_writer values(true,fingerprint_input)
  on conflict(singleton) do update set fingerprint=excluded.fingerprint;
end $$;
revoke all on function public.renmotor_pair_ga4(text) from public,anon,authenticated;
grant execute on function public.renmotor_pair_ga4(text) to authenticated;

create function public.renmotor_put_ga4(writer_token text, report jsonb) returns void language plpgsql security definer set search_path='' as $$
declare day_key date;
begin
  if not exists(select 1 from public.renmotor_ga4_writer where fingerprint=encode(sha256(convert_to(writer_token,'UTF8')),'hex')) then
    raise exception 'Writer not paired' using errcode='42501';
  end if;
  day_key := (report#>>'{periods,7,end}')::date;
  if day_key is null or day_key>(now() at time zone 'Asia/Taipei')::date
    or report->>'schema' is distinct from 'renmotor-ga4-aggregate-v1'
    or report->>'host' is distinct from 'renmotor-tw.github.io'
    or report->>'timezone' is distinct from 'Asia/Taipei'
    or report#>>'{periods,30,end}' is distinct from day_key::text
    or report#>>'{periods,month,end}' is distinct from day_key::text
    or octet_length(report::text)>50000 then raise exception 'Invalid report'; end if;
  insert into public.renmotor_ga4_daily(report_date,snapshot) values(day_key,report)
  on conflict(report_date) do update set snapshot=excluded.snapshot,received_at=now();
end $$;
revoke all on function public.renmotor_put_ga4(text,jsonb) from public,anon,authenticated;
grant execute on function public.renmotor_put_ga4(text,jsonb) to anon;