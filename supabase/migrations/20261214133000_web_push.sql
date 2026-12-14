create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users manage own push subscriptions"
  on public.push_subscriptions;
create policy "Users manage own push subscriptions"
  on public.push_subscriptions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete
  on public.push_subscriptions
  to authenticated;
grant all
  on public.push_subscriptions
  to service_role;

alter table public.notifications
  add column if not exists push_processed_at timestamptz;

update public.notifications
set push_processed_at = created_at
where push_processed_at is null;

create index if not exists notifications_pending_push_idx
  on public.notifications (user_id, created_at)
  where push_processed_at is null;
