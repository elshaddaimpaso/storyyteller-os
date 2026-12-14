"use client";

import { useState, useEffect } from "react";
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

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const categories = useLiveQuery(() => db.finance_categories.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(), [userId], []);
  const transactions = useLiveQuery(() => db.transactions.where("user_id").equals(userId).filter(t => t._sync_status !== "deleted").toArray(), [userId], []);
  const budgets = useLiveQuery(() => db.budgets.where("user_id").equals(userId).filter(b => b._sync_status !== "deleted").toArray(), [userId], []);
  const goals = useLiveQuery(() => db.savings_goals.where("user_id").equals(userId).filter(g => g._sync_status !== "deleted").toArray(), [userId], []);

  const currentMonth = new Date().toISOString().slice(0, 7);
  let monthIncome = 0;
  let monthExpense = 0;
  
  transactions.forEach(t => {
    if (t.occurred_on.startsWith(currentMonth)) {
      if (t.kind === "income") monthIncome += Number(t.amount);
      else monthExpense += Number(t.amount);
    }
  });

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