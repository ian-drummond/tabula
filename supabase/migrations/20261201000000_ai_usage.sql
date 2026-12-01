-- Daily count of AI requests per person, so the assistant (and the ai function) can stop at a daily cap.
-- Row level security is on with no policies: only Edge Functions (service role) read or write it.
create table if not exists public.ai_usage (
  owner uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null,
  n integer not null default 0,
  primary key (owner, day, kind)
);
alter table public.ai_usage enable row level security;

-- one atomic step: add one and return the new count
create or replace function public.ai_usage_bump(p_owner uuid, p_kind text)
returns integer language sql security definer set search_path = public as $$
  insert into public.ai_usage (owner, day, kind, n) values (p_owner, current_date, p_kind, 1)
  on conflict (owner, day, kind) do update set n = public.ai_usage.n + 1
  returning n;
$$;
revoke all on function public.ai_usage_bump(uuid, text) from public, anon, authenticated;
