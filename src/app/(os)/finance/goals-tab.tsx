"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { LocalGoal } from "@/lib/local-db/db";
import { deleteGoal } from "@/lib/local-db/finance-repository";
import { Button } from "@/components/ui/button";
import { GoalFormDialog } from "./goal-form-dialog";

export function GoalsTab({
  userId,
  defaultCurrency,
  goals,
}: {
  userId: string;
  defaultCurrency: string;
  goals: LocalGoal[];
}) {
  const [form, setForm] = useState<{ open: boolean; editing: LocalGoal | null }>({
    open: false,
    editing: null,
  });
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleDelete(goal: LocalGoal) {
    if (!window.confirm(`Delete "${goal.name}"?`)) return;
    setActionError(null);
    try {
      await deleteGoal(userId, goal.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete savings goal.");
    }
  }

  function formatAmount(amount: number, currency: string) {
    return `${currency} ${amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{goals.length} savings goals</p>
        <Button onClick={() => setForm({ open: true, editing: null })}>New goal</Button>
      </div>

      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}

      {goals.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">No savings goals set.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {goals.map((goal) => {
            const target = Number(goal.target_amount);
            const current = Number(goal.current_amount);
            const percent = Math.min((current / target) * 100, 100);

            return (
              <li key={goal.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{goal.name}</p>
                    {goal.deadline && (
                      <p className="mt-1 text-xs text-muted-foreground">Target date: {goal.deadline}</p>
                    )}
                  </div>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit savings goal"
                      title="Edit savings goal"
                      onClick={() => setForm({ open: true, editing: goal })}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete savings goal"
                      title="Delete savings goal"
                      onClick={() => void handleDelete(goal)}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatAmount(current, goal.currency)} saved of {formatAmount(target, goal.currency)} ({Math.round(percent)}%)
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <GoalFormDialog
          key={form.editing?.id ?? "new"}
          userId={userId}
          onClose={() => setForm({ open: false, editing: null })}
          initial={form.editing}
          defaultCurrency={defaultCurrency}
        />
      )}
    </div>
  );
}
