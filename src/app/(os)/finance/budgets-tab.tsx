"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type {
  LocalBudget,
  LocalCategory,
  LocalTransaction,
} from "@/lib/local-db/db";
import { deleteBudget } from "@/lib/local-db/finance-repository";
import { Button } from "@/components/ui/button";
import { BudgetFormDialog } from "./budget-form-dialog";

export function BudgetsTab({
  userId,
  currentMonth,
  defaultCurrency,
  categories,
  budgets,
  transactions,
}: {
  userId: string;
  currentMonth: string;
  defaultCurrency: string;
  categories: LocalCategory[];
  budgets: LocalBudget[];
  transactions: LocalTransaction[];
}) {
  const [form, setForm] = useState<{ open: boolean; editing: LocalBudget | null }>({
    open: false,
    editing: null,
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const expenseCategories = categories.filter((category) => category.kind === "expense");
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const monthBudgets = budgets.filter((budget) => budget.month === currentMonth);
  const monthKey = currentMonth.slice(0, 7);
  const spentByCategory = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.kind !== "expense" || !transaction.occurred_on.startsWith(monthKey)) continue;
    if (transaction.category_id) {
      spentByCategory.set(
        transaction.category_id,
        (spentByCategory.get(transaction.category_id) ?? 0) + Number(transaction.amount)
      );
    }
  }

  async function handleDelete(budget: LocalBudget) {
    if (!window.confirm("Delete this budget?")) return;
    setActionError(null);
    try {
      await deleteBudget(userId, budget.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete budget.");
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
        <p className="text-sm text-muted-foreground">{monthBudgets.length} budgets this month</p>
        <Button
          onClick={() => setForm({ open: true, editing: null })}
          disabled={expenseCategories.length === 0}
        >
          New budget
        </Button>
      </div>

      {expenseCategories.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Add an expense category in Transactions before setting a budget.
        </p>
      )}
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}

      {monthBudgets.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">No budgets set for this month.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {monthBudgets.map((budget) => {
            const spent = spentByCategory.get(budget.category_id) ?? 0;
            const limit = Number(budget.limit_amount);
            const remaining = limit - spent;
            const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : spent > 0 ? 100 : 0;

            return (
              <li key={budget.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{categoryById.get(budget.category_id)?.name ?? "Unknown category"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAmount(spent, budget.currency)} spent of {formatAmount(limit, budget.currency)}
                    </p>
                  </div>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit budget"
                      title="Edit budget"
                      onClick={() => setForm({ open: true, editing: budget })}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete budget"
                      title="Delete budget"
                      onClick={() => void handleDelete(budget)}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${remaining < 0 ? "bg-destructive" : "bg-[var(--accent-primary)]"}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className={`text-xs ${remaining < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                  {remaining < 0
                    ? `${formatAmount(Math.abs(remaining), budget.currency)} over budget`
                    : `${formatAmount(remaining, budget.currency)} remaining`}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {form.open && (
        <BudgetFormDialog
          key={form.editing?.id ?? "new"}
          userId={userId}
          onClose={() => setForm({ open: false, editing: null })}
          initial={form.editing}
          currentMonth={currentMonth}
          defaultCurrency={defaultCurrency}
          categories={expenseCategories}
        />
      )}
    </div>
  );
}
