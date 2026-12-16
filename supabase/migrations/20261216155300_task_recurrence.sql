alter table public.tasks
  add column if not exists recurrence_rule text not null default 'none',
  add column if not exists recurrence_end_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tasks_recurrence_rule_valid'
      and conrelid = 'public.tasks'::regclass
  ) then
    alter table public.tasks
      add constraint tasks_recurrence_rule_valid
      check (recurrence_rule in ('none', 'daily', 'weekly', 'monthly'));
  end if;
end $$;

create index if not exists tasks_recurrence_rule_idx
  on public.tasks (recurrence_rule)
  where deleted_at is null;
