create table if not exists public.fcm_installations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  installation_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, installation_id),
  check (length(installation_id) between 10 and 256)
);

create index if not exists fcm_installations_user_id_idx
  on public.fcm_installations (user_id);

alter table public.fcm_installations enable row level security;

drop policy if exists "Users manage own FCM installations"
  on public.fcm_installations;
create policy "Users manage own FCM installations"
  on public.fcm_installations
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete
  on public.fcm_installations
  to authenticated;
grant all
  on public.fcm_installations
  to service_role;

alter table public.notifications
  add column if not exists fcm_push_processed_at timestamptz;

update public.notifications
set fcm_push_processed_at = created_at
where fcm_push_processed_at is null;

create index if not exists notifications_pending_fcm_push_idx
  on public.notifications (user_id, created_at)
  where fcm_push_processed_at is null;
