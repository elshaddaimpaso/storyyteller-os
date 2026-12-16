"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Target } from "lucide-react";
import {
  listHabits,
  listHabitLogsForRange,
  upsertHabitLog,
} from "@/lib/queries/habits";
import type { Habit, HabitLog } from "@/lib/schemas/accountability";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";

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
    mutationFn: (input: Parameters<typeof upsertHabitLog>[0]) =>
      upsertHabitLog(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["today-habit-logs"] });
      qc.invalidateQueries({ queryKey: ["habit-logs"] });
    },
  });

  const countByHabit: Record<string, number> = {};
  for (const log of logs) countByHabit[log.habit_id] = log.count;

  const doneCount = habits.filter((h) => {
    const c = countByHabit[h.id] ?? 0;
    const target = h.frequency === "daily" ? h.target_per_period : 1;
    return c >= target;
  }).length;

  return (
    <DashboardWidgetCard
      widgetId="habits"
      variant="surface"
      className="flex flex-col p-3 md:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Today&apos;s habits
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Tap to log · one tap per session
          </p>
        </div>
        {habits.length > 0 && (
          <PriorityBadge
            tone={doneCount === habits.length ? "success" : "warning"}
          >
            {doneCount}/{habits.length}
          </PriorityBadge>
        )}
      </div>

      {habits.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No habits yet"
          hint="Add daily habits to track consistency."
          action={
            <Link
              href="/accountability"
              className="text-xs font-medium text-accent-amber underline-offset-2 hover:underline"
            >
              Add one →
            </Link>
          }
        />
      ) : (
        <ul className="space-y-1.5">
          {habits.map((h) => {
            const count = countByHabit[h.id] ?? 0;
            const target = h.frequency === "daily" ? h.target_per_period : 1;
            const done = count >= target;
            return (
              <li key={h.id} className="flex items-center gap-2.5 text-sm">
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
                      ? "border-accent-green bg-accent-green/15 text-accent-green"
                      : "border-border text-transparent hover:border-accent-green/60 hover:bg-accent-green/10"
                  }`}
                >
                  ✓
                </button>
                <span
                  className={
                    done
                      ? "text-muted-foreground line-through"
                      : "text-foreground"
                  }
                >
                  {h.name}
                </span>
                {target > 1 && (
                  <span className="ml-auto font-mono text-[10.5px] tabular-nums text-muted-foreground">
                    {count}/{target}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/accountability"
        className="mt-4 inline-block text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        Manage habits →
      </Link>
    </DashboardWidgetCard>
  );
}