"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { deleteHabit, upsertHabitLog } from "@/lib/local-db/accountability-repository";
import type { LocalHabit, LocalHabitLog } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";
import { HabitFormDialog } from "./habit-form-dialog";

export function HabitsTab({
  userId,
  today,
  habits,
  logs,
  last14Dates,
}: {
  userId: string;
  today: string;
  habits: LocalHabit[];
  logs: LocalHabitLog[];
  last14Dates: string[];
}) {
  const [form, setForm] = useState<{ open: boolean; editing: LocalHabit | null }>({ open: false, editing: null });

  const logMut = useMutation({
    mutationFn: (input: Parameters<typeof upsertHabitLog>[1]) => upsertHabitLog(userId, input),
  });

  const deleteMut = useMutation({
    mutationFn: (habitId: string) => deleteHabit(userId, habitId),
  });

  const countByHabitDate: Record<string, Record<string, number>> = {};
  for (const log of logs) {
    if (!countByHabitDate[log.habit_id]) countByHabitDate[log.habit_id] = {};
    countByHabitDate[log.habit_id][log.log_date] = log.count;
  }

  function logToday(habit: LocalHabit, current: number) {
    const target = habit.frequency === "daily" ? habit.target_per_period : 1;
    const next = current >= target ? 0 : current + 1;
    logMut.mutate({ habit_id: habit.id, log_date: today, count: next, notes: null });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{habits.length} habit{habits.length === 1 ? "" : "s"}</p>
        <Button onClick={() => setForm({ open: true, editing: null })}>New habit</Button>
      </div>

      {habits.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">No habits yet.</p>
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
                    className={`flex size-7 shrink-0 items-center justify-center rounded-md border text-xs transition-colors ${
                      done ? "bg-foreground text-background" : "hover:bg-accent"
                    }`}
                  >
                    {done ? "✓" : ""}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{h.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {h.frequency === "daily" ? `${todayCount} / ${target} today` : `Weekly target ${target}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${h.name}`}
                    disabled={deleteMut.isPending && deleteMut.variables === h.id}
                    onClick={() => {
                      if (confirm(`Delete the habit "${h.name}"?`)) {
                        deleteMut.reset();
                        deleteMut.mutate(h.id);
                      }
                    }}
                    className="text-xs text-muted-foreground hover:text-destructive disabled:opacity-50"
                  >
                    {deleteMut.isPending && deleteMut.variables === h.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
                <div className="mt-3 flex gap-1">
                  {last14Dates.map((d) => {
                    const c = countByHabitDate[h.id]?.[d] ?? 0;
                    const full = c >= target;
                    const partial = c > 0 && c < target;
                    return (
                      <div key={d} title={`${d}: ${c}`} className={`h-4 flex-1 rounded-sm border ${full ? "bg-foreground" : partial ? "bg-foreground/30" : "bg-muted"}`} />
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {deleteMut.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not delete habit: {deleteMut.error.message}
        </p>
      )}

      {form.open && (
        <HabitFormDialog key={form.editing?.id ?? "new-habit"} userId={userId} initial={form.editing} onClose={() => setForm({ open: false, editing: null })} />
      )}
    </div>
  );
}