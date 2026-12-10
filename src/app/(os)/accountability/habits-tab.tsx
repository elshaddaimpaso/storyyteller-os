"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listHabits,
  listHabitLogsForRange,
  upsertHabitLog,
  deleteHabit,
} from "@/lib/queries/habits";
import type { Habit, HabitLog } from "@/lib/schemas/accountability";
import { Button } from "@/components/ui/button";
import { HabitFormDialog } from "./habit-form-dialog";

export function HabitsTab({
  today,
  initialHabits,
  initialHabitLogs,
  last14Dates,
}: {
  today: string;
  initialHabits: Habit[];
  initialHabitLogs: HabitLog[];
  last14Dates: string[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{ open: boolean; editing: Habit | null }>({
    open: false,
    editing: null,
  });

  const { data: habits = initialHabits } = useQuery({
    queryKey: ["habits"],
    queryFn: listHabits,
    initialData: initialHabits,
  });

  const { data: logs = initialHabitLogs } = useQuery({
    queryKey: ["habit-logs", last14Dates[0], last14Dates[last14Dates.length - 1]],
    queryFn: () => listHabitLogsForRange(last14Dates[0], last14Dates[last14Dates.length - 1]),
    initialData: initialHabitLogs,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["habits"] });
    qc.invalidateQueries({ queryKey: ["habit-logs"] });
    qc.invalidateQueries({ queryKey: ["today-habits"] });
  };

  const logMut = useMutation({
    mutationFn: (input: Parameters<typeof upsertHabitLog>[0]) => upsertHabitLog(input),
    onSuccess: invalidate,
  });
  const deleteMut = useMutation({ mutationFn: deleteHabit, onSuccess: invalidate });

  // map habit_id -> date -> count
  const countByHabitDate: Record<string, Record<string, number>> = {};
  for (const log of logs) {
    if (!countByHabitDate[log.habit_id]) countByHabitDate[log.habit_id] = {};
    countByHabitDate[log.habit_id][log.log_date] = log.count;
  }

  function logToday(habit: Habit, current: number) {
    const target = habit.frequency === "daily" ? habit.target_per_period : 1;
    const next = current >= target ? 0 : current + 1;
    logMut.mutate({
      habit_id: habit.id,
      log_date: today,
      count: next,
      notes: null,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {habits.length} habit{habits.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New habit
        </Button>
      </div>

      {habits.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No habits yet. Add one to start tracking daily consistency.
        </p>
      ) : (
        <ul className="space-y-3">
          {habits.map((h) => {
            const todayCount = countByHabitDate[h.id]?.[today] ?? 0;
            const target = h.frequency === "daily" ? h.target_per_period : 1;
            const done = todayCount >= target;
            return (
              <li key={h.id} className="rounded-lg border bg-card p-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => logToday(h, todayCount)}
                    aria-label={done ? "Mark not done" : "Mark done"}
                    className={`flex size-7 shrink-0 items-center justify-center rounded-md border text-xs transition-colors ${
                      done
                        ? "bg-foreground text-background"
                        : "hover:bg-accent"
                    }`}
                  >
                    {done ? "✓" : ""}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{h.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {h.frequency === "daily"
                        ? `${todayCount} / ${target} today`
                        : `Weekly target ${target}`}
                      {h.description && ` · ${h.description}`}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      onClick={() => setForm({ open: true, editing: h })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete habit "${h.name}"?`))
                          deleteMut.mutate(h.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* 14-day mini grid */}
                <div className="mt-3 flex gap-1">
                  {last14Dates.map((d) => {
                    const c = countByHabitDate[h.id]?.[d] ?? 0;
                    const full = c >= target;
                    const partial = c > 0 && c < target;
                    return (
                      <div
                        key={d}
                        title={`${d}: ${c}`}
                        className={`h-4 flex-1 rounded-sm border ${
                          full
                            ? "bg-foreground"
                            : partial
                            ? "bg-foreground/30"
                            : "bg-muted"
                        }`}
                      />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <HabitFormDialog
          key={form.editing?.id ?? "new-habit"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}