import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  generateNotificationsForUserWithClient,
  getNotificationsLastRun,
} from "@/lib/queries/notifications";
import type { Task, CalendarEvent } from "@/lib/schemas/productivity";
import type { Assessment } from "@/lib/schemas/academic";
import type {
  DailyReview,
  Habit,
  HabitLog,
} from "@/lib/schemas/accountability";
import type { Prayer } from "@/lib/schemas/spiritual";
import type { Contact, FollowUp } from "@/lib/schemas/relationships";
import type { Project, ProjectWithStats } from "@/lib/schemas/projects";
import { TodayHabitsPanel } from "./today-habits-panel";
import { SpiritualSnapshot } from "./spiritual-snapshot";
import {
  RelationshipsSnapshot,
  type UpcomingImportantDate,
} from "./relationships-snapshot";
import { ActiveProjectsPanel } from "./active-projects-panel";

// Module-scope helpers — keeps impure Date.now() out of the component body.
const nowMs = (): number => Date.now();
const THIRTY_MINUTES_MS = 30 * 60 * 1000;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function todayLocalDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nextOccurrence(isoDate: string, from: Date): Date {
  const [, m, d] = isoDate.split("-").map(Number);
  let next = new Date(from.getFullYear(), m - 1, d);
  if (next.getTime() < from.getTime()) {
    next = new Date(from.getFullYear() + 1, m - 1, d);
  }
  return next;
}

function computeActiveProjects(
  projects: Project[],
  milestones: { project_id: string; completed_at: string | null }[],
  tasks: { project_id: string | null; status: string }[]
): ProjectWithStats[] {
  const mTotal: Record<string, number> = {};
  const mDone: Record<string, number> = {};
  for (const m of milestones) {
    mTotal[m.project_id] = (mTotal[m.project_id] ?? 0) + 1;
    if (m.completed_at) mDone[m.project_id] = (mDone[m.project_id] ?? 0) + 1;
  }
  const tTotal: Record<string, number> = {};
  const tDone: Record<string, number> = {};
  for (const t of tasks) {
    if (!t.project_id) continue;
    tTotal[t.project_id] = (tTotal[t.project_id] ?? 0) + 1;
    if (t.status === "done")
      tDone[t.project_id] = (tDone[t.project_id] ?? 0) + 1;
  }
  return projects
    .map((p) => ({
      ...p,
      milestone_total: mTotal[p.id] ?? 0,
      milestone_done: mDone[p.id] ?? 0,
      task_total: tTotal[p.id] ?? 0,
      task_done: tDone[p.id] ?? 0,
    }))
    .sort((a, b) => {
      const at = a.target_date ?? "9999-12-31";
      const bt = b.target_date ?? "9999-12-31";
      return at.localeCompare(bt);
    })
    .slice(0, 3);
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <span
        className={
          task.status === "done" ? "line-through text-muted-foreground" : ""
        }
      >
        {task.title}
      </span>
      {task.due_at && (
        <span className="shrink-0 text-xs text-muted-foreground">
          {new Date(task.due_at).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      )}
    </li>
  );
}

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  // Opportunistically generate notifications in the background if stale.
  // NOTE: `after()` forbids cookies(), so we pass the already-built client.
  const lastRun = await getNotificationsLastRun();
  const stale = !lastRun || nowMs() - lastRun.getTime() > THIRTY_MINUTES_MS;
  if (stale) {
    after(async () => {
      await generateNotificationsForUserWithClient(supabase, user.id);
    });
  }

  const now = new Date();
  const todayStart = startOfDay(now).toISOString();
  const todayEnd = addDays(startOfDay(now), 1).toISOString();
  const weekEnd = addDays(startOfDay(now), 7).toISOString();
  const assessmentEnd = addDays(startOfDay(now), 30).toISOString();
  const followUpEnd = addDays(startOfDay(now), 7).toISOString().slice(0, 10);
  const today = todayLocalDate();

  const [
    dueTodayRes,
    overdueRes,
    upcomingEventsRes,
    upcomingAssessmentsRes,
    todayReviewRes,
    habitsRes,
    todayHabitLogsRes,
    prayersRes,
    todayReflectionRes,
    followUpsRes,
    contactsWithDatesRes,
    activeProjectsRes,
    allMilestonesRes,
    projectTasksRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .gte("due_at", todayStart)
      .lt("due_at", todayEnd)
      .neq("status", "done")
      .neq("status", "archived")
      .order("due_at"),
    supabase
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .lt("due_at", todayStart)
      .neq("status", "done")
      .neq("status", "archived")
      .order("due_at", { ascending: false })
      .limit(5),
    supabase
      .from("calendar_events")
      .select("*")
      .is("deleted_at", null)
      .gte("starts_at", now.toISOString())
      .lt("starts_at", weekEnd)
      .order("starts_at")
      .limit(5),
    supabase
      .from("assessments")
      .select("*")
      .is("deleted_at", null)
      .gte("scheduled_at", now.toISOString())
      .lt("scheduled_at", assessmentEnd)
      .order("scheduled_at")
      .limit(5),
    supabase
      .from("daily_reviews")
      .select("*")
      .eq("review_date", today)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("habits")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("habit_logs")
      .select("*")
      .eq("log_date", today),
    supabase
      .from("prayers")
      .select("*")
      .is("deleted_at", null)
      .order("answered", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("spiritual_reflections")
      .select("id")
      .eq("reflection_date", today)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("follow_ups")
      .select("*")
      .eq("status", "open")
      .is("deleted_at", null)
      .lte("due_on", followUpEnd)
      .order("due_on"),
    supabase
      .from("contacts")
      .select("*")
      .not("important_date", "is", null)
      .is("deleted_at", null),
    supabase
      .from("projects")
      .select("*")
      .eq("status", "active")
      .is("deleted_at", null)
      .order("target_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("project_milestones")
      .select("project_id, completed_at")
      .is("deleted_at", null),
    supabase
      .from("tasks")
      .select("project_id, status")
      .is("deleted_at", null)
      .not("project_id", "is", null),
  ]);

  const dueToday = (dueTodayRes.data ?? []) as Task[];
  const overdue = (overdueRes.data ?? []) as Task[];
  const upcomingEvents = (upcomingEventsRes.data ?? []) as CalendarEvent[];
  const upcomingAssessments = (upcomingAssessmentsRes.data ??
    []) as Assessment[];
  const todayReview = (todayReviewRes.data ?? null) as DailyReview | null;
  const habits = (habitsRes.data ?? []) as Habit[];
  const todayHabitLogs = (todayHabitLogsRes.data ?? []) as HabitLog[];
  const prayers = (prayersRes.data ?? []) as Prayer[];
  const hasReflectionToday = !!todayReflectionRes.data;
  const upcomingFollowUps = (followUpsRes.data ?? []) as FollowUp[];
  const contactsWithDates = (contactsWithDatesRes.data ?? []) as Contact[];

  const importantDates: UpcomingImportantDate[] = [];
  for (const c of contactsWithDates) {
    if (!c.important_date) continue;
    const next = nextOccurrence(c.important_date, now);
    const days = Math.round(
      (next.getTime() - startOfDay(now).getTime()) / 86400000
    );
    if (days <= 30) {
      importantDates.push({
        contact_id: c.id,
        contact_name: c.name,
        label: c.important_date_label,
        next_occurrence: next.toISOString().slice(0, 10),
        days_until: days,
      });
    }
  }
  importantDates.sort((a, b) =>
    a.next_occurrence.localeCompare(b.next_occurrence)
  );

  const activeProjects = computeActiveProjects(
    (activeProjectsRes.data ?? []) as Project[],
    (allMilestonesRes.data ?? []) as {
      project_id: string;
      completed_at: string | null;
    }[],
    (projectTasksRes.data ?? []) as {
      project_id: string | null;
      status: string;
    }[]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Command Centre
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {now.toLocaleDateString([], {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TodayHabitsPanel
          today={today}
          initialHabits={habits}
          initialLogs={todayHabitLogs}
        />

        <ActiveProjectsPanel projects={activeProjects} />

        <section className="rounded-lg border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Due today</h2>
            <span className="text-xs text-muted-foreground">
              {dueToday.length}
            </span>
          </div>
          {dueToday.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing due today.</p>
          ) : (
            <ul className="divide-y">
              {dueToday.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
          <Link
            href="/tasks"
            className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Open tasks →
          </Link>
        </section>

        <section className="rounded-lg border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Overdue</h2>
            <span className="text-xs text-muted-foreground">
              {overdue.length}
            </span>
          </div>
          {overdue.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing overdue.</p>
          ) : (
            <ul className="divide-y">
              {overdue.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border bg-card p-4 md:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Today&apos;s review</h2>
            {todayReview ? (
              <span className="text-xs text-green-600">Recorded ✓</span>
            ) : (
              <span className="text-xs text-muted-foreground">
                Not yet recorded
              </span>
            )}
          </div>
          {todayReview ? (
            <div className="space-y-1 text-xs">
              {todayReview.went_well && (
                <p>
                  <span className="font-medium text-muted-foreground">
                    Went well:{" "}
                  </span>
                  <span className="whitespace-pre-wrap">
                    {todayReview.went_well}
                  </span>
                </p>
              )}
              {todayReview.tomorrow_priorities && (
                <p>
                  <span className="font-medium text-muted-foreground">
                    Tomorrow:{" "}
                  </span>
                  <span className="whitespace-pre-wrap">
                    {todayReview.tomorrow_priorities}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Take 2 minutes to close the day.
            </p>
          )}
          <Link
            href="/accountability"
            className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            {todayReview ? "View reviews →" : "Record review →"}
          </Link>
        </section>

        <SpiritualSnapshot
          initialPrayers={prayers}
          hasReflectionToday={hasReflectionToday}
        />

        <RelationshipsSnapshot
          today={today}
          initialFollowUps={upcomingFollowUps}
          importantDates={importantDates}
        />

        <section className="rounded-lg border bg-card p-4 md:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Next 7 days</h2>
            <span className="text-xs text-muted-foreground">
              {upcomingEvents.length}
            </span>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No upcoming events this week.
            </p>
          ) : (
            <ul className="divide-y">
              {upcomingEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-3 py-1.5 text-sm"
                >
                  <span>{ev.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(ev.starts_at).toLocaleString([], {
                      weekday: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/calendar"
            className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Open calendar →
          </Link>
        </section>

        <section className="rounded-lg border bg-card p-4 md:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Upcoming assessments (30 days)
            </h2>
            <span className="text-xs text-muted-foreground">
              {upcomingAssessments.length}
            </span>
          </div>
          {upcomingAssessments.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No assessments in the next 30 days.
            </p>
          ) : (
            <ul className="divide-y">
              {upcomingAssessments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-start justify-between gap-3 py-1.5 text-sm"
                >
                  <span>
                    <span className="uppercase text-[10px] text-muted-foreground">
                      {a.kind}
                    </span>{" "}
                    {a.title}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {a.scheduled_at
                      ? new Date(a.scheduled_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/academic"
            className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Open academic →
          </Link>
        </section>
      </div>
    </div>
  );
}