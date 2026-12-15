alter table public.study_sessions
  add column if not exists course_id uuid,
  add column if not exists topic_id uuid;

alter table public.notes
  add column if not exists topic_id uuid,
  add column if not exists lecture_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'study_sessions_course_id_fkey'
      and conrelid = 'public.study_sessions'::regclass
  ) then
    alter table public.study_sessions
      add constraint study_sessions_course_id_fkey
      foreign key (course_id) references public.courses(id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'study_sessions_topic_id_fkey'
      and conrelid = 'public.study_sessions'::regclass
  ) then
    alter table public.study_sessions
      add constraint study_sessions_topic_id_fkey
      foreign key (topic_id) references public.topics(id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'notes_topic_id_fkey'
      and conrelid = 'public.notes'::regclass
  ) then
    alter table public.notes
      add constraint notes_topic_id_fkey
      foreign key (topic_id) references public.topics(id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'notes_lecture_id_fkey'
      and conrelid = 'public.notes'::regclass
  ) then
    alter table public.notes
      add constraint notes_lecture_id_fkey
      foreign key (lecture_id) references public.lectures(id);
  end if;
end $$;

create index if not exists study_sessions_course_id_idx
  on public.study_sessions (course_id);
create index if not exists study_sessions_topic_id_idx
  on public.study_sessions (topic_id);
create index if not exists notes_topic_id_idx
  on public.notes (topic_id);
create index if not exists notes_lecture_id_idx
  on public.notes (lecture_id);

create or replace function public.validate_study_session_links()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  linked_course_id uuid;
  course_owner uuid;
begin
  if new.course_id is not null then
    select user_id into course_owner
    from public.courses
    where id = new.course_id;

    if course_owner is distinct from new.user_id then
      raise exception using
        errcode = '23503',
        message = 'Study session course must belong to the same user.';
    end if;
  end if;

  if new.topic_id is not null then
    select modules.course_id into linked_course_id
    from public.topics
    join public.modules on modules.id = topics.module_id
    where topics.id = new.topic_id
      and topics.user_id = new.user_id
      and modules.user_id = new.user_id;

    if linked_course_id is null then
      raise exception using
        errcode = '23503',
        message = 'Study session topic must belong to the same user.';
    end if;

    if new.course_id is not null and new.course_id <> linked_course_id then
      raise exception using
        errcode = '23514',
        message = 'Study session topic must belong to its selected course.';
    end if;

    new.course_id := linked_course_id;
  end if;

  return new;
end;
$$;

drop trigger if exists study_sessions_validate_links on public.study_sessions;
create trigger study_sessions_validate_links
before insert or update of course_id, topic_id, user_id
on public.study_sessions
for each row execute function public.validate_study_session_links();

create or replace function public.validate_note_academic_links()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  linked_user_id uuid;
begin
  if new.topic_id is not null then
    select user_id into linked_user_id
    from public.topics
    where id = new.topic_id;

    if linked_user_id is distinct from new.user_id then
      raise exception using
        errcode = '23503',
        message = 'Note topic must belong to the same user.';
    end if;
  end if;

  if new.lecture_id is not null then
    select user_id into linked_user_id
    from public.lectures
    where id = new.lecture_id;

    if linked_user_id is distinct from new.user_id then
      raise exception using
        errcode = '23503',
        message = 'Note lecture must belong to the same user.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists notes_validate_academic_links on public.notes;
create trigger notes_validate_academic_links
before insert or update of topic_id, lecture_id, user_id
on public.notes
for each row execute function public.validate_note_academic_links();
