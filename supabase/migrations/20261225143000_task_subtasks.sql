alter table public.tasks
  add column if not exists parent_task_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tasks_parent_task_id_fkey'
      and conrelid = 'public.tasks'::regclass
  ) then
    alter table public.tasks
      add constraint tasks_parent_task_id_fkey
      foreign key (parent_task_id) references public.tasks(id) on delete set null;
  end if;
end $$;

create index if not exists tasks_parent_task_id_idx
  on public.tasks (parent_task_id)
  where deleted_at is null;
