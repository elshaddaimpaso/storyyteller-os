import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getInsights } from "@/lib/queries/insights";
import { RefreshButton } from "./refresh-button";

function fmtMoney(n: number, currency: string): string {
  return `${currency} ${n.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function deltaLabel(curr: number, prev: number): { text: string; cls: string } {
  if (prev === 0 && curr === 0) return { text: "—", cls: "text-muted-foreground" };
  if (prev === 0) return { text: "new", cls: "text-muted-foreground" };
  const pct = ((curr - prev) / Math.abs(prev)) * 100;
  const sign = pct >= 0 ? "+" : "";
  return {
    text: `${sign}${Math.round(pct)}%`,
    cls:
      pct === 0
        ? "text-muted-foreground"
        : pct > 0
        ? "text-green-700"
        : "text-red-700",
  };
}

function BarChart({
  buckets,
  labelA,
  labelB,
}: {
  buckets: { label: string; a: number; b: number }[];
  labelA: string;
  labelB: string;
}) {
  const max = Math.max(1, ...buckets.flatMap((b) => [b.a, b.b]));
  return (
    <div>
      <div className="flex h-32 items-end gap-3 border-b pb-1">
        {buckets.map((b) => (
          <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-28 items-end gap-0.5">
              <div
                className="w-2 rounded-t-sm bg-foreground/70"
                style={{ height: `${(b.a / max) * 100}%` }}
                title={`${labelA}: ${b.a}`}
              />
              <div
                className="w-2 rounded-t-sm bg-green-600"
                style={{ height: `${(b.b / max) * 100}%` }}
                title={`${labelB}: ${b.b}`}
              />
            </div>
            <span className="text-[9px] text-muted-foreground">{b.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm bg-foreground/70" /> {labelA}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm bg-green-600" /> {labelB}
        </span>
      </div>
    </div>
  );
}

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const data = await getInsights();

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Computed from your own records. No external services, no AI.
          </p>
        </div>
        <RefreshButton />
      </div>

      {/* KPI strip */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Tasks done (30d)</p>
          <p className="mt-1 text-2xl font-semibold">
            {data.kpi.tasks_completed_30}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Habit consistency (14d)</p>
          <p className="mt-1 text-2xl font-semibold">
            {data.kpi.habit_consistency_14_pct}%
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Reviews (30d)</p>
          <p className="mt-1 text-2xl font-semibold">{data.kpi.reviews_30}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Assessment average</p>
          <p className="mt-1 text-2xl font-semibold">
            {data.kpi.assessment_avg_pct != null
              ? `${data.kpi.assessment_avg_pct}%`
              : "—"}
          </p>
        </div>
      </section>

      {/* Tasks + habits */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border bg-card p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Tasks · last 4 weeks</h2>
            <span className="text-xs text-muted-foreground">
              {data.tasks.open_count} open · {data.tasks.overdue_count} overdue
            </span>
          </div>
          {data.tasks.weekly.every((w) => w.created === 0 && w.completed === 0) ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No task activity in the last 4 weeks.
            </p>
          ) : (
            <BarChart
              buckets={data.tasks.weekly.map((w) => ({
                label: w.label,
                a: w.created,
                b: w.completed,
              }))}
              labelA="Created"
              labelB="Completed"
            />
          )}
        </section>

        <section className="rounded-lg border bg-card p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Habits · last 14 days</h2>
            <span className="text-xs text-muted-foreground">
              {data.habits.length} habit{data.habits.length === 1 ? "" : "s"}
            </span>
          </div>
          {data.habits.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No habits tracked yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.habits.map((h) => (
                <li key={h.habit_id}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="truncate font-medium">{h.name}</span>
                    <span className="ml-2 shrink-0 text-muted-foreground">
                      {h.consistency_pct}% · {h.days_logged}/{h.total_days}d
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full ${
                        h.consistency_pct >= 70
                          ? "bg-green-600"
                          : h.consistency_pct >= 40
                          ? "bg-orange-500"
                          : "bg-foreground"
                      }`}
                      style={{ width: `${h.consistency_pct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Accountability + finance */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border bg-card p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Accountability · last 4 weeks</h2>
            <span className="text-xs text-muted-foreground">
              {data.accountability.reviews_in_window} reviews
            </span>
          </div>
          <BarChart
            buckets={data.accountability.weekly_reviews.map((w) => ({
              label: w.label,
              a: w.count,
              b: 0,
            }))}
            labelA="Reviews"
            labelB=""
          />
          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border bg-muted/40 p-2">
              <dt className="text-muted-foreground">Mood avg</dt>
              <dd className="text-sm font-medium">
                {data.accountability.mood_avg != null
                  ? `${data.accountability.mood_avg}/5`
                  : "—"}
              </dd>
            </div>
            <div className="rounded-md border bg-muted/40 p-2">
              <dt className="text-muted-foreground">Energy avg</dt>
              <dd className="text-sm font-medium">
                {data.accountability.energy_avg != null
                  ? `${data.accountability.energy_avg}/5`
                  : "—"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">
            Finance · {data.finance.currency}
          </h2>
          <div className="space-y-2 text-xs">
            {(
              [
                ["Income", "income"],
                ["Expense", "expense"],
                ["Net", "net"],
              ] as const
            ).map(([label, key]) => {
              const curr = data.finance.this_month[key];
              const prev = data.finance.last_month[key];
              const d = deltaLabel(curr, prev);
              return (
                <div
                  key={key}
                  className="flex items-baseline justify-between gap-2 rounded-md border bg-muted/30 px-2 py-1.5"
                >
                  <span className="text-muted-foreground">{label}</span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-medium">
                      {fmtMoney(curr, data.finance.currency)}
                    </span>
                    <span className={`text-[10px] ${d.cls}`}>{d.text}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            Compared to last month.
          </p>
        </section>
      </div>

      <section className="space-y-4 rounded-lg border bg-card p-4">
        <div>
          <h2 className="text-sm font-semibold">Study insights · last 30 days</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Completed focus sessions, grouped by subject.
          </p>
        </div>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border bg-muted/30 p-3">
            <dt className="text-xs text-muted-foreground">Focus time</dt>
            <dd className="mt-1 text-lg font-semibold">
              {Math.floor(data.study.focus_minutes_30 / 60)}h{" "}
              {data.study.focus_minutes_30 % 60}m
            </dd>
          </div>
          <div className="rounded-md border bg-muted/30 p-3">
            <dt className="text-xs text-muted-foreground">Focus sessions</dt>
            <dd className="mt-1 text-lg font-semibold">{data.study.sessions_30}</dd>
          </div>
          <div className="rounded-md border bg-muted/30 p-3">
            <dt className="text-xs text-muted-foreground">Average session</dt>
            <dd className="mt-1 text-lg font-semibold">
              {data.study.average_minutes} min
            </dd>
          </div>
        </dl>
        {data.study.top_subjects.length === 0 ? (
          <p className="py-3 text-center text-xs text-muted-foreground">
            No completed focus sessions in the last 30 days.
          </p>
        ) : (
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Top subjects · {data.study.subject_count} total
            </p>
            <ul className="space-y-3">
              {data.study.top_subjects.map((subject) => (
                <li key={subject.subject}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="truncate font-medium">{subject.subject}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {subject.minutes} min · {subject.sessions} sessions
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-blue-500"
                      style={{
                        width: `${(subject.minutes / Math.max(1, data.study.top_subjects[0].minutes)) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Academic */}
      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold">Academic progress</h2>
        {data.academic.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            No courses yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.academic.map((c) => {
              const pct =
                c.topic_total > 0
                  ? Math.round((c.topic_done / c.topic_total) * 100)
                  : 0;
              return (
                <li key={c.course_id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium">
                      {c.title}
                      {c.code && (
                        <span className="ml-1.5 text-muted-foreground">
                          ({c.code})
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground">
                      {c.topic_done}/{c.topic_total} topics · {pct}%
                      {c.upcoming_assessments > 0 && (
                        <> · {c.upcoming_assessments} upcoming</>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="bg-green-600"
                      style={{
                        width:
                          c.topic_total > 0
                            ? `${(c.topic_done / c.topic_total) * 100}%`
                            : "0%",
                      }}
                    />
                    <div
                      className="bg-blue-500"
                      style={{
                        width:
                          c.topic_total > 0
                            ? `${(c.topic_in_progress / c.topic_total) * 100}%`
                            : "0%",
                      }}
                    />
                    <div
                      className="bg-orange-500"
                      style={{
                        width:
                          c.topic_total > 0
                            ? `${(c.topic_needs_review / c.topic_total) * 100}%`
                            : "0%",
                      }}
                    />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                    <span>Done {c.topic_done}</span>
                    <span>· In progress {c.topic_in_progress}</span>
                    <span>· Needs review {c.topic_needs_review}</span>
                    <span>· Not started {c.topic_not_started}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Activity */}
      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold">Activity · last 7 days</h2>
        <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          {(
            [
              ["Notes", data.activity.notes_created_7],
              ["Prayers", data.activity.prayers_created_7],
              ["Meetings", data.activity.meetings_created_7],
              ["Milestones done", data.activity.milestones_completed_7],
              ["Transactions", data.activity.transactions_created_7],
            ] as const
          ).map(([label, value]) => (
            <div
              key={label}
              className="rounded-md border bg-muted/30 p-2"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 text-lg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-center text-[10px] text-muted-foreground">
        Generated {new Date(data.generated_at).toLocaleString()}
      </p>
    </div>
  );
}