-- Reliability baseline additions.
-- This migration intentionally does not drop or recreate existing objects.

alter table public.profiles
  add column if not exists timezone text not null default 'Africa/Blantyre',
  add column if not exists reminder_time text not null default '08:00';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_timezone_valid'
  ) then
    alter table public.profiles
      add constraint profiles_timezone_valid
      check (timezone = 'UTC' or timezone like '%/%');
  end;
end $$;

create index if not exists tasks_deleted_updated_idx on public.tasks (deleted_at, updated_at);
create index if not exists notes_deleted_updated_idx on public.notes (deleted_at, updated_at);
create index if not exists projects_deleted_updated_idx on public.projects (deleted_at, updated_at);
