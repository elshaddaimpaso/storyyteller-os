# STORY OS — Row Level Security (RLS) Audit

All tables in STORY OS use Row Level Security to ensure that only the authenticated owner can access their data.

## Audit Checklist

To verify that RLS is correctly enforced:

1. **Create a second Supabase Auth account** (e.g., using a different email).
2. **Sign in to STORY OS** with that account.
3. Verify that every module page is empty (no records from the primary account are visible).
4. Verify that the Command Centre shows no stats or tasks from the primary account.

## Tables and Policies

| Table | Policy Name | Rule |
|---|---|---|
| `profiles` | Users view/update own profile | `(select auth.uid()) = id` |
| `tasks` | Users select/insert/update/delete own tasks | `(select auth.uid()) = user_id` |
| `projects` | Users select/insert/update/delete own projects | `(select auth.uid()) = user_id` |
| `calendar_events` | Users select/insert/update/delete own events | `(select auth.uid()) = user_id` |
| `courses` | Users select/insert/update/delete own courses | `(select auth.uid()) = user_id` |
| `modules` | Users select/insert/update/delete own modules | `(select auth.uid()) = user_id` |
| `topics` | Users select/insert/update/delete own topics | `(select auth.uid()) = user_id` |
| `lectures` | Users select/insert/update/delete own lectures | `(select auth.uid()) = user_id` |
| `assessments` | Users select/insert/update/delete own assessments | `(select auth.uid()) = user_id` |
| `notes` | Users select/insert/update/delete own notes | `(select auth.uid()) = user_id` |
| `tags` | Users select/insert/update/delete own tags | `(select auth.uid()) = user_id` |
| `note_tags` | Users select/insert/delete own note_tags | `(select auth.uid()) = user_id` |
| `sources` | Users select/insert/update/delete own sources | `(select auth.uid()) = user_id` |
| `daily_reviews` | Users select/insert/update/delete own reviews | `(select auth.uid()) = user_id` |
| `habits` | Users select/insert/update/delete own habits | `(select auth.uid()) = user_id` |
| `habit_logs` | Users select/insert/update/delete own habit logs | `(select auth.uid()) = user_id` |
| `commitments` | Users select/insert/update/delete own commitments | `(select auth.uid()) = user_id` |
| `scripture_bookmarks` | Users select/insert/update/delete own bookmarks | `(select auth.uid()) = user_id` |
| `prayers` | Users select/insert/update/delete own prayers | `(select auth.uid()) = user_id` |
| `spiritual_reflections` | Users select/insert/update/delete own reflections | `(select auth.uid()) = user_id` |
| `finance_categories` | Users select/insert/update/delete own categories | `(select auth.uid()) = user_id` |
| `transactions` | Users select/insert/update/delete own transactions | `(select auth.uid()) = user_id` |
| `budgets` | Users select/insert/update/delete own budgets | `(select auth.uid()) = user_id` |
| `savings_goals` | Users select/insert/update/delete own goals | `(select auth.uid()) = user_id` |
| `contacts` | Users select/insert/update/delete own contacts | `(select auth.uid()) = user_id` |
| `follow_ups` | Users select/insert/update/delete own follow-ups | `(select auth.uid()) = user_id` |
| `meetings` | Users select/insert/update/delete own meetings | `(select auth.uid()) = user_id` |
| `project_milestones` | Users select/insert/update/delete own milestones | `(select auth.uid()) = user_id` |
| `notifications` | Users select/insert/update/delete own notifications | `(select auth.uid()) = user_id` |
| `automation_runs` | Users select/insert/update own automation runs | `(select auth.uid()) = user_id` |

**Note**: The `automation_runs` table is a single-row-per-user table. RLS is enforced.

## Learning record relationships

The learning relationships migration adds nullable `course_id` and `topic_id` references to `study_sessions`, and nullable `topic_id` and `lecture_id` references to `notes`. Foreign keys protect record existence, and database triggers reject links to records owned by another user. A study session's selected topic must belong to its selected course; selecting a topic without a course fills the course reference from the topic's module.

Tasks already use the nullable `project_id` relationship. These changes do not add or relax RLS policies; verify the existing per-user policies after applying the migration.

## Verifying Policies via Supabase SQL Editor

Run this query to see all active RLS policies:
```sql
select schemaname, tablename, policyname, permissive, roles, cmd, qual
from pg_policies
where schemaname = 'public';