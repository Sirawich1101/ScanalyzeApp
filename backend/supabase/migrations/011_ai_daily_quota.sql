-- Run in staging first. Only the backend service role may reserve paid AI calls.
create table if not exists public.ai_daily_usage (
  day date not null,
  scope text not null,
  calls integer not null default 0 check (calls >= 0),
  primary key (day, scope)
);
alter table public.ai_daily_usage enable row level security;
revoke all on public.ai_daily_usage from anon, authenticated;

create or replace function public.reserve_ai_call(p_user_id uuid, p_user_limit integer, p_global_limit integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'UTC')::date;
  total integer;
  personal integer;
begin
  if p_user_id is null or p_user_limit < 1 or p_global_limit < 1 then
    raise exception 'invalid quota parameters';
  end if;
  -- Same lock across all instances: the check and both increments are atomic.
  perform pg_advisory_xact_lock(73492101);
  delete from public.ai_daily_usage where day < today - 2;
  select calls into total from public.ai_daily_usage where day = today and scope = 'global';
  select calls into personal from public.ai_daily_usage where day = today and scope = p_user_id::text;
  if coalesce(total, 0) >= p_global_limit or coalesce(personal, 0) >= p_user_limit then return false; end if;
  insert into public.ai_daily_usage values (today, 'global', 1)
    on conflict (day, scope) do update set calls = ai_daily_usage.calls + 1;
  insert into public.ai_daily_usage values (today, p_user_id::text, 1)
    on conflict (day, scope) do update set calls = ai_daily_usage.calls + 1;
  return true;
end;
$$;
revoke all on function public.reserve_ai_call(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_call(uuid, integer, integer) to service_role;

-- Keep account deletion complete, including short-lived usage metadata.
create or replace function public.remove_ai_usage_for_deleted_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.ai_daily_usage where scope = old.id::text;
  return old;
end;
$$;
drop trigger if exists scanalyze_remove_ai_usage on auth.users;
create trigger scanalyze_remove_ai_usage after delete on auth.users
for each row execute function public.remove_ai_usage_for_deleted_user();
