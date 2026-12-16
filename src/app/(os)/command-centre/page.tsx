import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  generateNotificationsForUserWithClient,
  getNotificationsLastRun,
} from "@/lib/queries/notifications";
import type { CalendarEvent, Task } from "@/lib/schemas/productivity";
import type { Assessment } from "@/lib/schemas/academic";
import type { DailyReview, Habit, HabitLog } from "@/lib/schemas/accountability";
import type { Prayer } from "@/lib/schemas/spiritual";
import type { Contact, FollowUp } from "@/lib/schemas/relationships";
import type { Project, ProjectWithStats } from "@/lib/schemas/projects";
import { StatCard } from "@/components/ui/stat-card";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FocusWidget } from "@/components/ui/focus-widget";
import { TodayHabitsPanel } from "./today-habits-panel";
import { SpiritualSnapshot } from "./spiritual-snapshot";
import {
  RelationshipsSnapshot,
  type UpcomingImportantDate,
} from "./relationships-snapshot";
import { ActiveProjectsPanel } from "./active-projects-panel";
import { CommandCentreGreeting } from "./command-centre-greeting";
import { DashboardWidgetLayout } from "@/components/appearance/dashboard-widget-layout";
import { CurrentTimeWidget } from "./current-time-widget";
import { WeatherWidget } from "./weather-widget";

const nowMs = (): number => Date.now();
const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const DAY_MS = 86_400_000;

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
      const result = await generateNotificationsForUserWithClient(supabase, user.id);
      if (result.error) {
        console.error("Command-centre notification generation failed:", result.error);
      }
    });
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayStartIso = todayStart.toISOString();
  const todayEndIso = addDays(todayStart, 1).toISOString();
  const assessmentEndIso = addDays(todayStart, 30).toISOString();
  const followUpEnd = addDays(todayStart, 7).toISOString().slice(0, 10);
  const today = todayLocalDate();

  const thirtyDaysAgo = addDays(todayStart, -29);

  const [
    dueTodayRes,
    overdueTasksRes,
    todayEventsRes,
    upcomingAssessmentsRes,
    todayReviewRes,
    habitsRes,
    habitLogs14Res,
    prayersRes,
    todayReflectionRes,
    followUpsRes,
    contactsWithDatesRes,
    activeProjectsRes,
    allMilestonesRes,
    projectTasksRes,
    recentTasksRes,
    profileRes,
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
      .order("due_at")
      .limit(4),
    supabase
      .from("calendar_events")
      .select("*")
      .is("deleted_at", null)
      .gte("starts_at", todayStartIso)
      .lt("starts_at", todayEndIso)
      .order("starts_at"),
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
      .gte("log_date", addDays(todayStart, -13).toISOString().slice(0, 10))
      .lte("log_date", today),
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
    supabase
      .from("tasks")
      .select("id, title, created_at, completed_at, status")
      .is("deleted_at", null)
      .gte("created_at", thirtyDaysAgo.toISOString()),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const dueToday = (dueTodayRes.data ?? []) as Task[];
  const overdueTasks = (overdueTasksRes.data ?? []) as Task[];
  const todayEvents = (todayEventsRes.data ?? []) as CalendarEvent[];
  const upcomingAssessments = (upcomingAssessmentsRes.data ?? []) as Assessment[];
  const todayReview = (todayReviewRes.data ?? null) as DailyReview | null;
  const habits = (habitsRes.data ?? []) as Habit[];
  const habitLogs14 = (habitLogs14Res.data ?? []) as HabitLog[];
  const prayers = (prayersRes.data ?? []) as Prayer[];
  const hasReflectionToday = !!todayReflectionRes.data;
  const upcomingFollowUps = (followUpsRes.data ?? []) as FollowUp[];
  const contactsWithDates = (contactsWithDatesRes.data ?? []) as Contact[];
  
  const recentTasks = (recentTasksRes.data ?? []) as {
    id: string;
    title: string;
    created_at: string;
    completed_at: string | null;
    status: string;
  }[];

  const tasksCompleted30 = recentTasks.filter(
    (t) => t.completed_at && new Date(t.completed_at) >= thirtyDaysAgo
  ).length;

  const importantDates: UpcomingImportantDate[] = [];
  for (const c of contactsWithDates) {
    if (!c.important_date) continue;
    const next = nextOccurrence(c.important_date, now);
    const days = Math.round((next.getTime() - todayStart.getTime()) / DAY_MS);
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
  importantDates.sort((a, b) => a.next_occurrence.localeCompare(b.next_occurrence));

  const activeProjects = computeActiveProjects(
    (activeProjectsRes.data ?? []) as Project[],
    (allMilestonesRes.data ?? []) as { project_id: string; completed_at: string | null }[],
    (projectTasksRes.data ?? []) as { project_id: string | null; status: string }[]
  );
  const displayName =
    profileRes.data?.display_name?.trim() ||
    (typeof user.user_metadata.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "") ||
    user.email?.split("@")[0] ||
    "there";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6 md:py-8">
      <header className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {now.toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <CommandCentreGreeting name={displayName} />
        </div>
      </header>

      {/* Organic Masonry-Style Grid */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        <DashboardWidgetLayout widgetId="current-time">
          <div className="md:col-span-1 lg:col-span-1">
            <CurrentTimeWidget />
          </div>
        </DashboardWidgetLayout>
        
        {/* Highlight Stat */}
        <DashboardWidgetLayout widgetId="tasks-completed">
        <div className="md:col-span-1 lg:col-span-1">
          <StatCard
            label="Tasks Completed"
            value={tasksCompleted30}
            hint="In the last 30 days"
            icon={CheckCircle2}
            highlight={true}
            widgetId="tasks-completed"
          />
        </div>
        </DashboardWidgetLayout>

        <DashboardWidgetLayout widgetId="weather">
          <div className="col-span-2 md:col-span-1">
            <WeatherWidget />
          </div>
        </DashboardWidgetLayout>

        {/* Focus Timer */}
        <DashboardWidgetLayout widgetId="focus-timer">
        <div className="col-span-2 md:col-span-1 lg:col-span-1">
          <FocusWidget />
        </div>
        </DashboardWidgetLayout>

        {/* Habits (Spans 2 cols on desktop) */}
        <DashboardWidgetLayout widgetId="habits">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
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
        </DashboardWidgetLayout>

        {/* Due Today */}
        <DashboardWidgetLayout widgetId="due-today">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <DashboardWidgetCard
            widgetId="due-today"
            className="flex h-full flex-col p-3 md:p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Tasks</h2>
              <Link href="/tasks" className="text-xs text-muted-foreground hover:text-foreground">
                View all →
              </Link>
            </div>
            {dueToday.length === 0 && overdueTasks.length === 0 ? (
              <EmptyState icon={ListChecks} title="Nothing due today" hint="Your day is open." />
            ) : (
              <div className="space-y-4">
                {overdueTasks.length > 0 && (
                  <div>
                    <h3 className="mb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-accent-rose">
                      Overdue
                    </h3>
                    <ul className="divide-y divide-white/5">
                      {overdueTasks.map((task) => (
                        <li key={task.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="min-w-0 flex-1 truncate">{task.title}</span>
                          <PriorityBadge tone="danger">{task.priority}</PriorityBadge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {dueToday.length > 0 && (
                  <div>
                    <h3 className="mb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Due today
                    </h3>
                    <ul className="divide-y divide-white/5">
                      {dueToday.slice(0, 4).map((task) => (
                        <li key={task.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="min-w-0 flex-1 truncate">{task.title}</span>
                          <PriorityBadge tone={task.priority === "urgent" ? "danger" : "info"}>
                            {task.priority}
                          </PriorityBadge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </DashboardWidgetCard>
        </div>
        </DashboardWidgetLayout>

        <DashboardWidgetLayout widgetId="active-projects">
        <div className="col-span-2 md:col-span-1 lg:col-span-1">
          <ActiveProjectsPanel projects={activeProjects} />
        </div>
        </DashboardWidgetLayout>

        <DashboardWidgetLayout widgetId="assessments">
        <div className="col-span-2 md:col-span-1 lg:col-span-1">
           <DashboardWidgetCard
             widgetId="assessments"
             className="flex h-full flex-col p-3 md:p-5"
           >
             <h2 className="text-sm font-semibold tracking-tight mb-4">Assessments</h2>
             {upcomingAssessments.length === 0 ? (
               <EmptyState icon={BookOpenCheck} title="No assessments" hint="Next 30 days" />
             ) : (
               <ul className="space-y-2">
                 {upcomingAssessments.slice(0, 3).map(a => (
                   <li key={a.id} className="text-xs flex justify-between items-center">
                     <span className="truncate max-w-[120px]">{a.title}</span>
                     <span className="font-mono text-muted-foreground">
                       {a.scheduled_at && new Date(a.scheduled_at).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                     </span>
                   </li>
                 ))}
               </ul>
             )}
           </DashboardWidgetCard>
        </div>
        </DashboardWidgetLayout>

        {/* Daily Review */}
        <DashboardWidgetLayout widgetId="daily-review">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <DashboardWidgetCard
            widgetId="daily-review"
            className="flex h-full flex-col p-3 md:p-5"
          >
             <h2 className="text-sm font-semibold tracking-tight mb-4 flex items-center gap-2">
               Daily Review
               {todayReview && <span className="text-accent-green">✓</span>}
             </h2>
             {todayReview ? (
               <p className="text-xs text-muted-foreground line-clamp-4">{todayReview.went_well || "Review recorded."}</p>
             ) : (
               <div className="flex flex-col items-center justify-center h-full space-y-2">
                 <Sparkles className="size-5 text-muted-foreground" />
                 <p className="text-xs text-muted-foreground text-center">
                   You haven&apos;t recorded your daily review yet.
                 </p>
                 <Link href="/accountability" className="text-xs font-medium text-[var(--accent-primary)] hover:underline">
                   Record now →
                 </Link>
               </div>
             )}
          </DashboardWidgetCard>
        </div>
        </DashboardWidgetLayout>

        <DashboardWidgetLayout widgetId="schedule">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <DashboardWidgetCard
            widgetId="schedule"
            className="flex h-full flex-col p-3 md:p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Today&apos;s schedule</h2>
              <Link href="/calendar" className="text-xs text-muted-foreground hover:text-foreground">
                Open calendar →
              </Link>
            </div>
            {todayEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Nothing scheduled today"
                hint="Add an event to see it in your daily plan."
              />
            ) : (
              <ul className="divide-y divide-white/5">
                {todayEvents.map((event) => (
                  <li key={event.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{event.title}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {event.all_day
                        ? "All day"
                        : new Date(event.starts_at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DashboardWidgetCard>
        </div>
        </DashboardWidgetLayout>

        {/* Spiritual & Relationships */}
        <DashboardWidgetLayout widgetId="spiritual">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <SpiritualSnapshot
            initialPrayers={prayers}
            hasReflectionToday={hasReflectionToday}
          />
        </div>
        </DashboardWidgetLayout>
        
        <DashboardWidgetLayout widgetId="relationships">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <RelationshipsSnapshot
            today={today}
            initialFollowUps={upcomingFollowUps}
            importantDates={importantDates}
          />
        </div>
        </DashboardWidgetLayout>

      </div>
    </div>
  );
}