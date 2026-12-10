import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  Activity as ActivityIcon,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Flag,
  ListChecks,
  NotebookPen,
  Sparkles,
  Target,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  generateNotificationsForUserWithClient,
  getNotificationsLastRun,
} from "@/lib/queries/notifications";
import type { Task, CalendarEvent } from "@/lib/schemas/productivity";
import type { Assessment } from "@/lib/schemas/academic";
import type { DailyReview, Habit } from "@/lib/schemas/accountability";
import type { Prayer } from "@/lib/schemas/spiritual";
import type { Contact, FollowUp } from "@/lib/schemas/relationships";
import type { Project, ProjectWithStats } from "@/lib/schemas/projects";
import { StatCard } from "@/components/ui/stat-card";
import { ChartCard } from "@/components/ui/chart-card";
import { BarChart } from "@/components/ui/bar-chart";
import { ProgressBar } from "@/components/ui/progress-bar";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ActivityTimeline,
  type ActivityItem,
} from "@/components/ui/activity-timeline";
import { TodayHabitsPanel } from "./today-habits-panel";
import { SpiritualSnapshot } from "./spiritual-snapshot";
import {
  RelationshipsSnapshot,
  type UpcomingImportantDate,
} from "./relationships-snapshot";
import { ActiveProjectsPanel } from "./active-projects-panel";

const nowMs = (): number => Date.now();
const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const DAY_MS = 86_400_000;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
function startOfWeekMonday(d: Date) {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() + diff);
  return s;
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
function weekLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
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

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const lastRun = await getNotificationsLastRun();
  const stale = !lastRun || nowMs() - lastRun.getTime() > THIRTY_MINUTES_MS;
  if (stale) {
    after(async () => {
      await generateNotificationsForUserWithClient(supabase, user.id);
    });
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayStartIso = todayStart.toISOString();
  const todayEndIso = addDays(todayStart, 1).toISOString();
  const weekEndIso = addDays(todayStart, 7).toISOString();
  const assessmentEndIso = addDays(todayStart, 30).toISOString();
  const followUpEnd = addDays(todayStart, 7).toISOString().slice(0, 10);
  const today = todayLocalDate();

  const fourWeeksStart = startOfWeekMonday(todayStart);
  fourWeeksStart.setDate(fourWeeksStart.getDate() - 21);
  const fourWeeksStartIso = fourWeeksStart.toISOString();

  const fourteenDaysAgo = addDays(todayStart, -13);
  const thirtyDaysAgo = addDays(todayStart, -29);

  const [
    dueTodayRes,
    overdueRes,
    upcomingEventsRes,
    upcomingAssessmentsRes,
    todayReviewRes,
    habitsRes,
    habitLogs14Res,
    reviews30Res,
    prayersRes,
    todayReflectionRes,
    followUpsRes,
    contactsWithDatesRes,
    activeProjectsRes,
    allMilestonesRes,
    projectTasksRes,
    recentTasksForChartRes,
    recentMilestonesRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .gte("due_at", todayStartIso)
      .lt("due_at", todayEndIso)
      .neq("status", "done")
      .neq("status", "archived")
      .order("due_at"),
    supabase
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .lt("due_at", todayStartIso)
      .neq("status", "done")
      .neq("status", "archived")
      .order("due_at", { ascending: false })
      .limit(5),
    supabase
      .from("calendar_events")
      .select("*")
      .is("deleted_at", null)
      .gte("starts_at", now.toISOString())
      .lt("starts_at", weekEndIso)
      .order("starts_at")
      .limit(5),
    supabase
      .from("assessments")
      .select("*")
      .is("deleted_at", null)
      .gte("scheduled_at", now.toISOString())
      .lt("scheduled_at", assessmentEndIso)
      .order("scheduled_at"),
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
      .select("habit_id, log_date, count")
      .gte("log_date", fourteenDaysAgo.toISOString().slice(0, 10))
      .lte("log_date", today),
    supabase
      .from("daily_reviews")
      .select("id, review_date, mood, energy")
      .is("deleted_at", null)
      .gte("review_date", thirtyDaysAgo.toISOString().slice(0, 10)),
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
      .select("project_id, completed_at, title, due_on, created_at, id")
      .is("deleted_at", null),
    supabase
      .from("tasks")
      .select("project_id, status")
      .is("deleted_at", null)
      .not("project_id", "is", null),
    supabase
      .from("tasks")
      .select("id, title, created_at, completed_at, status")
      .is("deleted_at", null)
      .or(
        `created_at.gte.${fourWeeksStartIso},completed_at.gte.${fourWeeksStartIso}`
      ),
    supabase
      .from("project_milestones")
      .select("id, title, completed_at")
      .is("deleted_at", null)
      .not("completed_at", "is", null)
      .gte("completed_at", fourWeeksStartIso),
  ]);

  const dueToday = (dueTodayRes.data ?? []) as Task[];
  const overdue = (overdueRes.data ?? []) as Task[];
  const upcomingEvents = (upcomingEventsRes.data ?? []) as CalendarEvent[];
  const upcomingAssessments = (upcomingAssessmentsRes.data ??
    []) as Assessment[];
  const todayReview = (todayReviewRes.data ?? null) as DailyReview | null;
  const habits = (habitsRes.data ?? []) as Habit[];
  const habitLogs14 = (habitLogs14Res.data ?? []) as {
    habit_id: string;
    log_date: string;
    count: number;
  }[];
  const reviews30 = (reviews30Res.data ?? []) as {
    id: string;
    review_date: string;
    mood: number | null;
    energy: number | null;
  }[];
  const prayers = (prayersRes.data ?? []) as Prayer[];
  const hasReflectionToday = !!todayReflectionRes.data;
  const upcomingFollowUps = (followUpsRes.data ?? []) as FollowUp[];
  const contactsWithDates = (contactsWithDatesRes.data ?? []) as Contact[];
  const recentTasks = (recentTasksForChartRes.data ?? []) as {
    id: string;
    title: string;
    created_at: string;
    completed_at: string | null;
    status: string;
  }[];
  const recentMilestones = (recentMilestonesRes.data ?? []) as {
    id: string;
    title: string;
    completed_at: string;
  }[];

  const tasksCompleted30 = recentTasks.filter(
    (t) => t.completed_at && new Date(t.completed_at) >= thirtyDaysAgo
  ).length;

  const fourteenDayTotal = 14;
  const habitConsistencyAvg =
    habits.length === 0
      ? 0
      : Math.round(
          habits.reduce((sum, h) => {
            const logs = habitLogs14.filter(
              (l) => l.habit_id === h.id && l.count > 0
            );
            const target = h.frequency === "daily" ? h.target_per_period : 1;
            const daysHit = logs.filter((l) => l.count >= target).length;
            return sum + (daysHit / fourteenDayTotal) * 100;
          }, 0) / habits.length
        );

  const reviews30Count = reviews30.length;

  const weekStarts: Date[] = [];
  for (let i = 3; i >= 0; i--) {
    const w = startOfWeekMonday(todayStart);
    w.setDate(w.getDate() - i * 7);
    weekStarts.push(w);
  }
  const weeklyBuckets = weekStarts.map((w) => ({
    label: weekLabel(w),
    values: { created: 0, completed: 0 } as Record<string, number>,
  }));
  for (const t of recentTasks) {
    const createdWeek = startOfWeekMonday(new Date(t.created_at));
    const ci = weeklyBuckets.findIndex(
      (_, idx) => weekStarts[idx].getTime() === createdWeek.getTime()
    );
    if (ci >= 0) weeklyBuckets[ci].values.created++;

    if (t.completed_at) {
      const doneWeek = startOfWeekMonday(new Date(t.completed_at));
      const di = weeklyBuckets.findIndex(
        (_, idx) => weekStarts[idx].getTime() === doneWeek.getTime()
      );
      if (di >= 0) weeklyBuckets[di].values.completed++;
    }
  }

  const habitConsistency = habits.map((h) => {
    const logs = habitLogs14.filter(
      (l) => l.habit_id === h.id && l.count > 0
    );
    const target = h.frequency === "daily" ? h.target_per_period : 1;
    const daysHit = logs.filter((l) => l.count >= target).length;
    return {
      habit_id: h.id,
      name: h.name,
      pct: Math.round((daysHit / fourteenDayTotal) * 100),
      daysHit,
      daysTotal: fourteenDayTotal,
    };
  });

  const importantDates: UpcomingImportantDate[] = [];
  for (const c of contactsWithDates) {
    if (!c.important_date) continue;
    const next = nextOccurrence(c.important_date, now);
    const days = Math.round(
      (next.getTime() - todayStart.getTime()) / DAY_MS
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

  const activityItems: ActivityItem[] = [];
  for (const t of recentTasks.slice(0, 20)) {
    if (t.completed_at && new Date(t.completed_at) >= fourWeeksStart) {
      activityItems.push({
        id: `t-${t.id}`,
        when: t.completed_at,
        label: t.title,
        detail: "Task completed",
        icon: CheckCircle2,
        accent: "green",
      });
    }
  }
  for (const m of recentMilestones) {
    activityItems.push({
      id: `m-${m.id}`,
      when: m.completed_at,
      label: m.title,
      detail: "Milestone completed",
      icon: Flag,
      accent: "cyan",
    });
  }
  for (const r of reviews30.slice(0, 10)) {
    activityItems.push({
      id: `r-${r.id}`,
      when: new Date(r.review_date + "T12:00:00").toISOString(),
      label: "Daily review logged",
      detail: r.mood != null ? `Mood ${r.mood}/5` : undefined,
      icon: NotebookPen,
      accent: "purple",
    });
  }
  activityItems.sort(
    (a, b) => new Date(b.when).getTime() - new Date(a.when).getTime()
  );
  const recentActivity = activityItems.slice(0, 8);

  const scored = upcomingAssessments.filter(
    (a) => a.score != null && a.max_score != null && Number(a.max_score) > 0
  );
  const assessmentCount = upcomingAssessments.length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <header className="space-y-1">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {now.toLocaleDateString([], {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </p>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">
          Command Centre
        </h1>
        <p className="text-sm text-muted-foreground">
          A picture of what matters today.
        </p>
      </header>

      {/* Stat cards — full width row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tasks done · 30d"
          value={tasksCompleted30}
          hint="Completed in the last 30 days"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          label="Habit consistency · 14d"
          value={`${habitConsistencyAvg}%`}
          hint={`${habits.length} habit${habits.length === 1 ? "" : "s"} tracked`}
          icon={Target}
          accent="amber"
        />
        <StatCard
          label="Reviews · 30d"
          value={reviews30Count}
          hint="Daily reflections logged"
          icon={NotebookPen}
          accent="purple"
        />
        <StatCard
          label="Assessments · 30d"
          value={assessmentCount}
          hint="Upcoming in the next 30 days"
          icon={BookOpenCheck}
          accent="blue"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ChartCard
          title="Weekly task activity"
          subtitle="Created vs completed over the last 4 weeks"
          className="md:col-span-2"
        >
          <BarChart
            data={weeklyBuckets}
            series={[
              { key: "created", label: "Created", accent: "blue" },
              { key: "completed", label: "Completed", accent: "green" },
            ]}
            height={160}
            emptyHint="No task activity in the last 4 weeks."
          />
        </ChartCard>

        <TodayHabitsPanel
          today={today}
          initialHabits={habits}
          initialLogs={habitLogs14
            .filter((l) => l.log_date === today)
            .map((l, i) => ({
              id: `today-${l.habit_id}-${i}`,
              user_id: "",
              habit_id: l.habit_id,
              log_date: l.log_date,
              count: l.count,
              notes: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }))}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard
          title="Habit consistency"
          subtitle="Over the last 14 days"
          badge={
            <PriorityBadge tone="success">{habitConsistencyAvg}%</PriorityBadge>
          }
        >
          {habitConsistency.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No habits yet"
              hint="Add daily habits in Accountability to see consistency here."
              action={
                <Link
                  href="/accountability"
                  className="text-xs font-medium text-accent-amber underline-offset-2 hover:underline"
                >
                  Open accountability →
                </Link>
              }
            />
          ) : (
            <ul className="space-y-3">
              {habitConsistency.map((h) => (
                <li key={h.habit_id}>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="truncate font-medium">{h.name}</span>
                    <span className="ml-2 shrink-0 font-mono tabular-nums text-muted-foreground">
                      {h.daysHit}/{h.daysTotal}d
                    </span>
                  </div>
                  <ProgressBar value={h.pct} accent="green" size="sm" />
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ActiveProjectsPanel projects={activeProjects} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard
          title="Due today"
          subtitle={`${dueToday.length} task${dueToday.length === 1 ? "" : "s"}`}
          action={
            <Link
              href="/tasks"
              className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Open →
            </Link>
          }
        >
          {dueToday.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="Nothing due today"
              hint="Your day is open."
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {dueToday.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <PriorityBadge
                    tone={
                      t.priority === "urgent"
                        ? "danger"
                        : t.priority === "high"
                        ? "warning"
                        : "info"
                    }
                  >
                    {t.priority}
                  </PriorityBadge>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard
          title="Overdue"
          subtitle={`${overdue.length} task${overdue.length === 1 ? "" : "s"}`}
          badge={
            overdue.length > 0 ? (
              <PriorityBadge tone="danger">Attention</PriorityBadge>
            ) : undefined
          }
        >
          {overdue.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Nothing overdue"
              hint="You're on top of it."
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {overdue.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-accent-rose">
                    {t.due_at &&
                      new Date(t.due_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      <ChartCard
        title="This week"
        subtitle={`${upcomingEvents.length} event${upcomingEvents.length === 1 ? "" : "s"} in the next 7 days`}
        action={
          <Link
            href="/calendar"
            className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Calendar →
          </Link>
        }
      >
        {upcomingEvents.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nothing scheduled this week"
            hint="Add events from the calendar."
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {upcomingEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="min-w-0 flex-1 truncate">{ev.title}</span>
                <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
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
      </ChartCard>

      <div className="grid gap-4 md:grid-cols-2">
        <SpiritualSnapshot
          initialPrayers={prayers}
          hasReflectionToday={hasReflectionToday}
        />
        <RelationshipsSnapshot
          today={today}
          initialFollowUps={upcomingFollowUps}
          importantDates={importantDates}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Recent activity" subtitle="Across all systems">
          <ActivityTimeline items={recentActivity} />
        </ChartCard>

        <ChartCard
          title="Upcoming assessments"
          subtitle={`${upcomingAssessments.length} in the next 30 days`}
          badge={
            scored.length > 0 ? (
              <PriorityBadge tone="info">
                {scored.length} scored
              </PriorityBadge>
            ) : undefined
          }
          action={
            <Link
              href="/academic"
              className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Academic →
            </Link>
          }
        >
          {upcomingAssessments.length === 0 ? (
            <EmptyState
              icon={BookOpenCheck}
              title="No assessments scheduled"
              hint="Add assessments from a course page in Academic."
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {upcomingAssessments.slice(0, 8).map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <PriorityBadge tone="info">{a.kind}</PriorityBadge>
                    <span className="truncate">{a.title}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                    {a.scheduled_at &&
                      new Date(a.scheduled_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      <ChartCard
        title="Today's review"
        badge={
          todayReview ? (
            <PriorityBadge tone="success">Recorded</PriorityBadge>
          ) : (
            <PriorityBadge tone="warning">Pending</PriorityBadge>
          )
        }
        action={
          <Link
            href="/accountability"
            className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            {todayReview ? "View →" : "Record →"}
          </Link>
        }
      >
        {todayReview ? (
          <div className="space-y-2 text-xs leading-relaxed">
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
            {!todayReview.went_well && !todayReview.tomorrow_priorities && (
              <p className="text-muted-foreground">
                Review recorded — no notes this time.
              </p>
            )}
          </div>
        ) : (
          <EmptyState
            icon={ActivityIcon}
            title="Close the day"
            hint="Take two minutes to record what went well and what matters tomorrow."
            action={
              <Link
                href="/accountability"
                className="text-xs font-medium text-accent-amber underline-offset-2 hover:underline"
              >
                Record review →
              </Link>
            }
          />
        )}
      </ChartCard>
    </div>
  );
}