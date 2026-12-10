"use client";

import { useState } from "react";
import type {
  FinanceCategory,
  Transaction,
  SavingsGoal,
  BudgetWithSpent,
} from "@/lib/schemas/finance";
import { TransactionsTab } from "./transactions-tab";
import { BudgetsTab } from "./budgets-tab";
import { GoalsTab } from "./goals-tab";

type Tab = "transactions" | "budgets" | "goals";

function fmt(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function FinanceClient({
  today,
  currentMonth,
  defaultCurrency,
  initialCategories,
  initialTransactions,
  initialGoals,
  initialBudgets,
  monthIncome,
  monthExpense,
}: {
  today: string;
  currentMonth: string;
  defaultCurrency: string;
  initialCategories: FinanceCategory[];
  initialTransactions: Transaction[];
  initialGoals: SavingsGoal[];
  initialBudgets: BudgetWithSpent[];
  monthIncome: number;
  monthExpense: number;
}) {
  const [tab, setTab] = useState<Tab>("transactions");

  const net = monthIncome - monthExpense;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Income, expenditure, budgets and savings goals.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Income this month</p>
          <p className="mt-1 text-lg font-semibold text-green-700">
            {fmt(monthIncome, defaultCurrency)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Expense this month</p>
          <p className="mt-1 text-lg font-semibold text-red-700">
            {fmt(monthExpense, defaultCurrency)}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">Net</p>
          <p
            className={`mt-1 text-lg font-semibold ${
              net >= 0 ? "text-green-700" : "text-red-700"
            }`}
          >
            {fmt(net, defaultCurrency)}
          </p>
        </div>
      </section>

      <div className="flex gap-1 border-b">
        {(
          [
            ["transactions", "Transactions"],
            ["budgets", "Budgets"],
            ["goals", "Savings Goals"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === key
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "transactions" && (
        <TransactionsTab
          today={today}
          defaultCurrency={defaultCurrency}
          initialCategories={initialCategories}
          initialTransactions={initialTransactions}
        />
      )}
      {tab === "budgets" && (
        <BudgetsTab
          currentMonth={currentMonth}
          defaultCurrency={defaultCurrency}
          categories={initialCategories}
          initialBudgets={initialBudgets}
        />
      )}
      {tab === "goals" && (
        <GoalsTab
          defaultCurrency={defaultCurrency}
          initialGoals={initialGoals}
        />
      )}
    </div>
  );
}