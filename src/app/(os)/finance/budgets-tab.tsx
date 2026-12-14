"use client";

import type { LocalCategory, LocalBudget } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";

export function BudgetsTab({
  userId: _userId,
  defaultCurrency: _defaultCurrency,
  categories: _categories,
  budgets,
}: {
  userId: string;
  currentMonth: string;
  defaultCurrency: string;
  categories: LocalCategory[];
  budgets: LocalBudget[];
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{budgets.length} budgets</p>
        <Button>New budget</Button>
      </div>
      {budgets.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No budgets set.</p>}
    </div>
  );
}