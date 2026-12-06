-- Push notifications: task reminders and the morning review (supabase/functions/push).

-- Each device that turned notifications on: its push address and keys, and its time zone (the morning notification and
-- Done times use the most recently seen device's zone). The app writes its own rows; the push function forgets a device
-- the push service says is gone.
create table public.push_subs (
  endpoint   text primary key,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  tz         text,
  label      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_ok    timestamptz
);
create index push_subs_owner on public.push_subs (owner);
alter table public.push_subs enable row level security;
create policy "own push devices read"   on public.push_subs for select using (owner = auth.uid());
create policy "own push devices add"    on public.push_subs for insert with check (owner = auth.uid());
create policy "own push devices update" on public.push_subs for update using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own push devices delete" on public.push_subs for delete using (owner = auth.uid());
create trigger push_subs_touch before update on public.push_subs
  for each row execute function public.touch_updated_at();

-- What was sent, so nothing is sent twice ("r:<task>:<moment>", "m:<local day>"). Service role only.
create table public.push_sent (
  owner   uuid not null references auth.users(id) on delete cascade,
  key     text not null,
  sent_at timestamptz not null default now(),
  primary key (owner, key)
);
alter table public.push_sent enable row level security;

-- The VAPID keys and the secret that signs Done / Snooze buttons, made by the push function on its first run.
-- Service role only: no policies.
create table public.push_config (
  id        int primary key check (id = 1),
  vapid     jsonb not null,
  secret    text not null,
  last_tick timestamptz
);
alter table public.push_config enable row level security;

-- true at most once per gap: the push function's tick runs only when this says so
create or replace function public.push_tick_gate(gap_seconds int) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.push_config set last_tick = now()
    where id = 1 and (last_tick is null or last_tick < now() - make_interval(secs => gap_seconds));
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.push_tick_gate(int) from public, anon, authenticated;

-- Every minute, ask the push function to send what is due. The function's address is public (it is in config.toml too);
-- the call carries nothing secret.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.schedule(
  'push-tick',
  '* * * * *',
  $$select net.http_post(
      url := 'https://tkhujafyhjfjuotyrzrz.supabase.co/functions/v1/push',
      body := '{"op":"tick"}'::jsonb,
      headers := '{"content-type":"application/json"}'::jsonb,
      timeout_milliseconds := 25000
    )$$
);
