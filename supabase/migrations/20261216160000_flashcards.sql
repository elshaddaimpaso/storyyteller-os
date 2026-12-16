create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid references public.notes(id) on delete set null,
  front text not null,
  back text not null,
  interval_days integer not null default 1,
  ease_factor double precision not null default 2.5,
  repetitions integer not null default 0,
  due_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.flashcards enable row level security;

drop policy if exists "flashcards_select_own" on public.flashcards;
create policy "flashcards_select_own" on public.flashcards
  for select using (auth.uid() = user_id);
drop policy if exists "flashcards_insert_own" on public.flashcards;
create policy "flashcards_insert_own" on public.flashcards
  for insert with check (auth.uid() = user_id);
drop policy if exists "flashcards_update_own" on public.flashcards;
create policy "flashcards_update_own" on public.flashcards
  for update using (auth.uid() = user_id);

create index if not exists flashcards_due_user_idx
  on public.flashcards (user_id, due_at)
  where deleted_at is null;
