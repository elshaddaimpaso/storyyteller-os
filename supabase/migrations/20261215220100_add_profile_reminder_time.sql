alter table public.profiles
  add column if not exists reminder_time text not null default '08:00';

notify pgrst, 'reload schema';
