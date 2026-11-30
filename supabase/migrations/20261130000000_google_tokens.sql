-- Google connection: one row per user, written and read only by the Edge Functions (service role).
-- Row level security is on with no policies, so the browser can never read the refresh token.
create table public.google_tokens (
  owner         uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  scope         text,
  email         text,
  updated_at    timestamptz not null default now()
);
alter table public.google_tokens enable row level security;
