import Link from "next/link";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Task, CalendarEvent } from "@/lib/schemas/productivity";
import type { Assessment } from "@/lib/schemas/academic";

export const instant = false;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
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
  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const now = new Date();
  const todayStart = startOfDay(now).toISOString();
  const todayEnd = addDays(startOfDay(now), 1).toISOString();
  const weekEnd = addDays(startOfDay(now), 7).toISOString();
  const assessmentEnd = addDays(startOfDay(now), 30).toISOString();

  const [
    dueTodayRes,
    overdueRes,
    upcomingEventsRes,
    upcomingAssessmentsRes,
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
  ]);

  const dueToday = (dueTodayRes.data ?? []) as Task[];
  const overdue = (overdueRes.data ?? []) as Task[];
  const upcomingEvents = (upcomingEventsRes.data ?? []) as CalendarEvent[];
  const upcomingAssessments = (upcomingAssessmentsRes.data ??
    []) as Assessment[];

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