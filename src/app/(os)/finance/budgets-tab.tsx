"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listBudgetsForMonth,
  deleteBudget,
} from "@/lib/queries/finance";
import type {
  FinanceCategory,
  BudgetWithSpent,
} from "@/lib/schemas/finance";
import { Button } from "@/components/ui/button";
import { BudgetFormDialog } from "./budget-form-dialog";

function fmt(n: number, currency: string): string {
  return `${currency} ${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function BudgetsTab({
  currentMonth,
  defaultCurrency,
  categories,
  initialBudgets,
}: {
  currentMonth: string;
  defaultCurrency: string;
  categories: FinanceCategory[];
  initialBudgets: BudgetWithSpent[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: BudgetWithSpent | null;
  }>({ open: false, editing: null });

  const { data: budgets = initialBudgets } = useQuery({
    queryKey: ["budgets", currentMonth],
    queryFn: () => listBudgetsForMonth(currentMonth),
    initialData: initialBudgets,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["budgets", currentMonth] });

  const deleteMut = useMutation({ mutationFn: deleteBudget, onSuccess: invalidate });

  const expenseCategories = categories.filter((c) => c.kind === "expense");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {budgets.length} budget{budgets.length === 1 ? "" : "s"} ·{" "}
          {new Date(currentMonth + "T00:00:00").toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </p>
        <Button
          onClick={() => setForm({ open: true, editing: null })}
          disabled={expenseCategories.length === 0}
        >
          New budget
        </Button>
      </div>

      {expenseCategories.length === 0 && (
        <p className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
          Create an expense category first (in the Transactions tab) before
          setting budgets.
        </p>
      )}

      {budgets.length === 0 && expenseCategories.length > 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No budgets yet. Set a monthly limit per category to track spending.
        </p>
      ) : (
        <ul className="space-y-3">
          {budgets.map((b) => {
            const limit = Number(b.limit_amount);
            const pct = limit > 0 ? Math.min(100, (b.spent / limit) * 100) : 0;
            const over = b.remaining < 0;
            return (
              <li key={b.id} className="rounded-lg border bg-card p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">
                      {b.category?.name ?? "Unknown category"}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {fmt(b.spent, b.currency)} of {fmt(limit, b.currency)} ·{" "}
                      {over
                        ? `${fmt(-b.remaining, b.currency)} over`
                        : `${fmt(b.remaining, b.currency)} remaining`}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 text-xs">
                    <button
                      onClick={() => setForm({ open: true, editing: b })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            `Delete budget for "${b.category?.name ?? "category"}"?`
                          )
                        )
                          deleteMut.mutate(b.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full ${
                      over
                        ? "bg-destructive"
                        : pct >= 80
                        ? "bg-orange-500"
                        : "bg-foreground"
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <BudgetFormDialog
          key={form.editing?.id ?? `new-${currentMonth}`}
          currentMonth={currentMonth}
          defaultCurrency={defaultCurrency}
          categories={expenseCategories}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}