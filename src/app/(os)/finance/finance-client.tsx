"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import { TransactionsTab } from "./transactions-tab";
import { BudgetsTab } from "./budgets-tab";
import { GoalsTab } from "./goals-tab";

type Tab = "transactions" | "budgets" | "goals";

function fmt(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function FinanceClient({
  userId,
  defaultCurrency,
}: {
  userId: string;
  defaultCurrency: string;
}) {
  const [tab, setTab] = useState<Tab>("transactions");
  const [selectedMonth, setSelectedMonth] = useState(() => new Date());

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const categories = useLiveQuery(() => db.finance_categories.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(), [userId], []);
  const transactions = useLiveQuery(() => db.transactions.where("user_id").equals(userId).filter(t => t._sync_status !== "deleted").toArray(), [userId], []);
  const budgets = useLiveQuery(() => db.budgets.where("user_id").equals(userId).filter(b => b._sync_status !== "deleted").toArray(), [userId], []);
  const goals = useLiveQuery(() => db.savings_goals.where("user_id").equals(userId).filter(g => g._sync_status !== "deleted").toArray(), [userId], []);

  const currentMonth = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, "0")}`;
  let monthIncome = 0;
  let monthExpense = 0;
  
  transactions.forEach(t => {
    if (t.occurred_on.startsWith(currentMonth)) {
      if (t.kind === "income") monthIncome += Number(t.amount);
      else monthExpense += Number(t.amount);
    }
  });

  const net = monthIncome - monthExpense;
  const monthExpensesByCategory = new Map<string, number>();
  transactions.forEach((transaction) => {
    if (transaction.kind !== "expense" || !transaction.occurred_on.startsWith(currentMonth)) return;
    const key = transaction.category_id ?? "uncategorised";
    monthExpensesByCategory.set(key, (monthExpensesByCategory.get(key) ?? 0) + Number(transaction.amount));
  });
  const topCategories = Array.from(monthExpensesByCategory.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - (5 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const expense = transactions
      .filter((transaction) => transaction.kind === "expense" && transaction.occurred_on.startsWith(key))
      .reduce((total, transaction) => total + Number(transaction.amount), 0);
    return { key, label: date.toLocaleDateString([], { month: "short" }), expense };
  });
  const maxTrend = Math.max(1, ...trend.map((item) => item.expense));
  const previousYearMonth = `${selectedMonth.getFullYear() - 1}-${String(selectedMonth.getMonth() + 1).padStart(2, "0")}`;
  const previousYearExpense = transactions
    .filter((transaction) => transaction.kind === "expense" && transaction.occurred_on.startsWith(previousYearMonth))
    .reduce((total, transaction) => total + Number(transaction.amount), 0);
  const yearChange = previousYearExpense
    ? ((monthExpense - previousYearExpense) / previousYearExpense) * 100
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
            <p className="mt-1 text-sm text-muted-foreground">Income, expenditure, budgets and savings goals.</p>
          </div>
          <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
            <button type="button" aria-label="Previous month" onClick={() => setSelectedMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-2 text-muted-foreground hover:bg-accent">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={() => setSelectedMonth(new Date())} className="min-w-32 text-xs font-medium">
              {selectedMonth.toLocaleDateString([], { month: "long", year: "numeric" })}
            </button>
            <button type="button" aria-label="Next month" onClick={() => setSelectedMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-2 text-muted-foreground hover:bg-accent">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Income this month</p>
          <p className="mt-1 text-lg font-semibold text-green-700">{fmt(monthIncome, defaultCurrency)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Expense this month</p>
          <p className="mt-1 text-lg font-semibold text-red-700">{fmt(monthExpense, defaultCurrency)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Net</p>
          <p className={`mt-1 text-lg font-semibold ${net >= 0 ? "text-green-700" : "text-red-700"}`}>
            {fmt(net, defaultCurrency)}
          </p>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Spending by category</p>
              <p className="mt-1 text-sm font-medium">{selectedMonth.toLocaleDateString([], { month: "long" })}</p>
            </div>
            {yearChange !== null && (
              <span className={`rounded-full px-2 py-1 text-[10px] ${yearChange > 0 ? "bg-red-500/10 text-red-600" : "bg-green-500/10 text-green-700"}`}>
                {yearChange > 0 ? "+" : ""}{yearChange.toFixed(0)}% vs last year
              </span>
            )}
          </div>
          {topCategories.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">No expenses for this month.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topCategories.map(([categoryId, amount]) => {
                const share = monthExpense > 0 ? (amount / monthExpense) * 100 : 0;
                return (
                  <div key={categoryId}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>{categoryNames.get(categoryId) ?? "Uncategorised"}</span>
                      <span className="text-muted-foreground">{fmt(amount, defaultCurrency)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-[var(--accent-primary)]" style={{ width: `${share}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Six-month spending trend</p>
          <div className="mt-5 flex h-32 items-end gap-2">
            {trend.map((item) => (
              <div key={item.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div
                  className="w-full max-w-10 rounded-t-md bg-[var(--accent-primary)]/70"
                  style={{ height: `${Math.max(item.expense ? 8 : 2, (item.expense / maxTrend) * 92)}px` }}
                  title={`${item.label}: ${fmt(item.expense, defaultCurrency)}`}
                />
                <span className="text-[10px] text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex gap-1 border-b">
        {(["transactions", "budgets", "goals"] as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === key ? "border-[var(--accent-primary)] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {key.charAt(0).toUpperCase() + key.slice(1)}
          </button>
        ))}
      </div>

      {tab === "transactions" && (
        <TransactionsTab
          userId={userId}
          defaultCurrency={defaultCurrency}
          categories={categories}
          transactions={transactions}
        />
      )}
      {tab === "budgets" && (
        <BudgetsTab
          userId={userId}
          currentMonth={`${currentMonth}-01`}
          defaultCurrency={defaultCurrency}
          categories={categories}
          budgets={budgets}
          transactions={transactions}
        />
      )}
      {tab === "goals" && (
        <GoalsTab
          userId={userId}
          defaultCurrency={defaultCurrency}
          goals={goals}
        />
      )}
    </div>
  );
}