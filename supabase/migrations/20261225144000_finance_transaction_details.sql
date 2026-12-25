alter table public.transactions
  add column if not exists merchant text,
  add column if not exists receipt_url text,
  add column if not exists recurrence_rule text not null default 'none';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'transactions_recurrence_rule_valid'
      and conrelid = 'public.transactions'::regclass
  ) then
    alter table public.transactions
      add constraint transactions_recurrence_rule_valid
      check (recurrence_rule in ('none', 'daily', 'weekly', 'monthly'));
  end if;
end $$;
