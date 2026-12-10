"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  listHabits,
  listHabitLogsForRange,
  upsertHabitLog,
} from "@/lib/queries/habits";
import type { Habit, HabitLog } from "@/lib/schemas/accountability";

export function TodayHabitsPanel({
  today,
  initialHabits,
  initialLogs,
}: {
  today: string;
  initialHabits: Habit[];
  initialLogs: HabitLog[];
}) {
  const qc = useQueryClient();

  const { data: habits = initialHabits } = useQuery({
    queryKey: ["today-habits"],
    queryFn: listHabits,
    initialData: initialHabits,
  });

  const { data: logs = initialLogs } = useQuery({
    queryKey: ["today-habit-logs", today],
    queryFn: () => listHabitLogsForRange(today, today),
    initialData: initialLogs,
  });

  const logMut = useMutation({
    mutationFn: (input: Parameters<typeof upsertHabitLog>[0]) => upsertHabitLog(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["today-habit-logs"] });
      qc.invalidateQueries({ queryKey: ["habit-logs"] });
    },
  });

  const countByHabit: Record<string, number> = {};
  for (const log of logs) countByHabit[log.habit_id] = log.count;

  if (habits.length === 0) {
    return (
      <section className="rounded-lg border bg-card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Today&apos;s habits</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          No habits yet.{" "}
          <Link
            href="/accountability"
            className="underline-offset-2 hover:underline"
          >
            Add one →
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border bg-card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Today&apos;s habits</h2>
        <span className="text-xs text-muted-foreground">
          {habits.filter((h) => {
            const c = countByHabit[h.id] ?? 0;
            const target = h.frequency === "daily" ? h.target_per_period : 1;
            return c >= target;
          }).length}{" "}
          / {habits.length}
        </span>
      </div>
      <ul className="space-y-1.5">
        {habits.map((h) => {
          const count = countByHabit[h.id] ?? 0;
          const target = h.frequency === "daily" ? h.target_per_period : 1;
          const done = count >= target;
          return (
            <li key={h.id} className="flex items-center gap-2 text-sm">
              <button
                onClick={() =>
                  logMut.mutate({
                    habit_id: h.id,
                    log_date: today,
                    count: done ? 0 : count + 1,
                    notes: null,
                  })
                }
                aria-label={done ? "Mark not done" : "Mark done"}
                className={`flex size-5 shrink-0 items-center justify-center rounded border text-[10px] transition-colors ${
                  done
                    ? "bg-foreground text-background"
                    : "hover:bg-accent"
                }`}
              >
                {done ? "✓" : ""}
              </button>
              <span className={done ? "text-muted-foreground line-through" : ""}>
                {h.name}
              </span>
              {target > 1 && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {count}/{target}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <Link
        href="/accountability"
        className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        Manage habits →
      </Link>
    </section>
  );
}