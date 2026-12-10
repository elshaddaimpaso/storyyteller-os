"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listSavingsGoals,
  deleteSavingsGoal,
} from "@/lib/queries/finance";
import type { SavingsGoal } from "@/lib/schemas/finance";
import { Button } from "@/components/ui/button";
import { GoalFormDialog } from "./goal-form-dialog";

function fmt(n: number, currency: string): string {
  return `${currency} ${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function GoalsTab({
  defaultCurrency,
  initialGoals,
}: {
  defaultCurrency: string;
  initialGoals: SavingsGoal[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: SavingsGoal | null;
  }>({ open: false, editing: null });

  const { data: goals = initialGoals } = useQuery({
    queryKey: ["savings-goals"],
    queryFn: listSavingsGoals,
    initialData: initialGoals,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["savings-goals"] });

  const deleteMut = useMutation({
    mutationFn: deleteSavingsGoal,
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {goals.length} goal{goals.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New goal
        </Button>
      </div>

      {goals.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No savings goals yet. Name what you&apos;re saving toward.
        </p>
      ) : (
        <ul className="space-y-3">
          {goals.map((g) => {
            const target = Number(g.target_amount);
            const current = Number(g.current_amount);
            const pct =
              target > 0 ? Math.min(100, (current / target) * 100) : 0;
            const done = current >= target;
            return (
              <li key={g.id} className="rounded-lg border bg-card p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">
                      {g.name} {done && "✓"}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {fmt(current, g.currency)} of {fmt(target, g.currency)}
                      {g.deadline && (
                        <>
                          {" "}
                          · by{" "}
                          {new Date(g.deadline + "T00:00:00").toLocaleDateString()}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      onClick={() => setForm({ open: true, editing: g })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete goal "${g.name}"?`))
                          deleteMut.mutate(g.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full ${done ? "bg-green-600" : "bg-foreground"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <GoalFormDialog
          key={form.editing?.id ?? "new-goal"}
          defaultCurrency={defaultCurrency}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}