"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { LocalTask } from "@/lib/local-db/db";
import { GlassCard } from "@/components/ui/glass-card";
import { ContextWeatherWidget } from "./context-weather-widget";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function taskDateKey(task: LocalTask) {
  if (!task.due_at) return null;
  const dueDate = new Date(task.due_at);
  return Number.isNaN(dueDate.getTime()) ? null : dateKey(dueDate);
}

function taskPriorityOrder(priority: LocalTask["priority"]) {
  return { urgent: 0, high: 1, medium: 2, low: 3 }[priority];
}

function getNextTask(tasks: LocalTask[]) {
  return tasks
    .filter((task) => task.status === "todo" || task.status === "in_progress")
    .sort((a, b) => {
      const dueA = a.due_at ? new Date(a.due_at).getTime() : Number.POSITIVE_INFINITY;
      const dueB = b.due_at ? new Date(b.due_at).getTime() : Number.POSITIVE_INFINITY;
      return dueA - dueB || taskPriorityOrder(a.priority) - taskPriorityOrder(b.priority);
    })[0];
}

export function ContextPanel({ userId }: { userId: string }) {
  const tasks = useLiveQuery(
    () =>
      db.tasks
        .where("user_id")
        .equals(userId)
        .filter((task) => task._sync_status !== "deleted" && !task.deleted_at)
        .toArray(),
    [userId]
  );
  const [month, setMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: firstDay.getDay() }, () => null),
      ...Array.from({ length: dayCount }, (_, index) => index + 1),
    ];
  }, [month]);

  const tasksByDate = useMemo(() => {
    const result = new Map<string, LocalTask[]>();
    for (const task of tasks ?? []) {
      const key = taskDateKey(task);
      if (!key || (task.status !== "todo" && task.status !== "in_progress")) continue;
      result.set(key, [...(result.get(key) ?? []), task]);
    }
    return result;
  }, [tasks]);

  const selectedDateTasks = tasksByDate.get(dateKey(selectedDate)) ?? [];
  const nextTask = getNextTask(tasks ?? []);
  const todayKey = dateKey(new Date());
  const selectedDateLabel = selectedDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  function changeMonth(offset: number) {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(nextMonth);
    setSelectedDate(nextMonth);
  }

  return (
    <GlassCard className="hidden w-72 shrink-0 flex-col xl:flex">
      <div className="flex h-14 items-center border-b border-white/5 px-4">
        <h2 className="text-[13px] font-semibold tracking-tight">Today</h2>
      </div>

      <div className="space-y-6 overflow-y-auto p-4 custom-scrollbar">
        <ContextWeatherWidget />

        <section aria-labelledby="context-calendar-heading">
          <div className="mb-3 flex items-center justify-between">
            <h3
              id="context-calendar-heading"
              className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70"
            >
              Calendar
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="rounded p-1 text-muted-foreground hover:bg-white/5 hover:text-foreground"
                aria-label="Previous month"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="min-w-24 text-center text-xs text-muted-foreground">
                {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="rounded p-1 text-muted-foreground hover:bg-white/5 hover:text-foreground"
                aria-label="Next month"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAYS.map((day, index) => (
              <span
                key={`${day}-${index}`}
                className="py-1 text-[10px] text-muted-foreground/60"
                aria-hidden="true"
              >
                {day}
              </span>
            ))}
            {calendarDays.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const date = new Date(month.getFullYear(), month.getMonth(), day);
              const key = dateKey(date);
              const hasTasks = (tasksByDate.get(key)?.length ?? 0) > 0;
              const isSelected = dateKey(selectedDate) === key;
              const isToday = todayKey === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  aria-label={`${date.toLocaleDateString(undefined, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}${hasTasks ? `, ${tasksByDate.get(key)?.length} tasks due` : ""}`}
                  aria-pressed={isSelected}
                  className={`relative mx-auto flex size-7 items-center justify-center rounded-full text-[11px] transition-colors ${
                    isSelected
                      ? "bg-[var(--accent-primary)] font-semibold text-black"
                      : isToday
                        ? "border border-[var(--accent-primary)] text-foreground"
                        : "text-muted-foreground hover:bg-white/10 hover:text-foreground"
                  }`}
                >
                  {day}
                  {hasTasks && (
                    <span
                      className={`absolute bottom-0.5 size-1 rounded-full ${
                        isSelected ? "bg-black/70" : "bg-[var(--accent-primary)]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 border-t border-white/5 pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <CalendarDays className="size-3" />
              {selectedDateLabel}
              <span>·</span>
              {selectedDateTasks.length} task{selectedDateTasks.length === 1 ? "" : "s"}
            </p>
            {selectedDateTasks.length > 0 ? (
              <ul className="space-y-1.5">
                {selectedDateTasks.slice(0, 2).map((task) => (
                  <li key={task.id}>
                    <Link
                      href="/tasks"
                      className="block truncate text-xs text-foreground/90 hover:text-[var(--accent-primary)]"
                    >
                      {task.title}
                    </Link>
                  </li>
                ))}
                {selectedDateTasks.length > 2 && (
                  <li className="text-[11px] text-muted-foreground">
                    +{selectedDateTasks.length - 2} more
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-[11px] text-muted-foreground">Nothing due.</p>
            )}
          </div>
        </section>

        <section aria-labelledby="context-next-heading">
          <h3
            id="context-next-heading"
            className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70"
          >
            Next up
          </h3>
          {nextTask ? (
            <Link
              href="/tasks"
              className="block rounded-lg border border-white/5 bg-white/[0.03] p-3 transition-colors hover:bg-white/[0.06]"
            >
              <p className="line-clamp-2 text-xs font-medium text-foreground">
                {nextTask.title}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {nextTask.due_at
                  ? `Due ${new Date(nextTask.due_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}`
                  : "No due date"}
                {" · "}
                {nextTask.priority} priority
              </p>
            </Link>
          ) : (
            <p className="text-xs text-muted-foreground">
              {tasks === undefined ? "Loading tasks…" : "You’re all caught up."}
            </p>
          )}
          <Link
            href="/tasks"
            className="mt-2 inline-block text-[11px] text-[var(--accent-primary)] hover:underline"
          >
            View tasks
          </Link>
        </section>

        <section aria-labelledby="context-shortcuts-heading">
          <h3
            id="context-shortcuts-heading"
            className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70"
          >
            Shortcuts
          </h3>
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">App launcher</dt>
              <dd className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground/80">
                ⌘K
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Notifications</dt>
              <dd className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground/80">
                ⌘⇧N
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </GlassCard>
  );
}
