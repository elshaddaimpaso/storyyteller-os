"use client";

import { useState } from "react";
import { Pencil, Trash2, Plus } from "lucide-react";
import type { FinanceKind } from "@/lib/schemas/finance";
import type { LocalCategory, LocalTransaction } from "@/lib/local-db/db";
import {
  deleteCategory,
  deleteTransaction,
} from "@/lib/local-db/finance-repository";
import { Button } from "@/components/ui/button";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { CategoryFormDialog } from "./category-form-dialog";

export function TransactionsTab({
  userId,
  defaultCurrency,
  categories,
  transactions,
}: {
  userId: string;
  defaultCurrency: string;
  categories: LocalCategory[];
  transactions: LocalTransaction[];
}) {
  const [showTxForm, setShowTxForm] = useState<{ open: boolean; editing: LocalTransaction | null; kind: FinanceKind }>({ open: false, editing: null, kind: "expense" });
  const [showCategories, setShowCategories] = useState(false);
  const [categoryForm, setCategoryForm] = useState<{ open: boolean; editing: LocalCategory | null }>({ open: false, editing: null });
  const [actionError, setActionError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | FinanceKind>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const catById = new Map(categories.map((c) => [c.id, c]));
  const filteredTransactions = transactions
    .filter((transaction) => kindFilter === "all" || transaction.kind === kindFilter)
    .filter((transaction) => categoryFilter === "all" || transaction.category_id === categoryFilter)
    .filter((transaction) => !startDate || transaction.occurred_on >= startDate)
    .filter((transaction) => !endDate || transaction.occurred_on <= endDate)
    .filter((transaction) => {
      if (!query.trim()) return true;
      const needle = query.trim().toLowerCase();
      return (
        transaction.notes?.toLowerCase().includes(needle) ||
        catById.get(transaction.category_id ?? "")?.name.toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));

  async function handleDelete(transaction: LocalTransaction) {
    if (!window.confirm("Delete this transaction?")) return;
    setActionError(null);
    try {
      await deleteTransaction(userId, transaction.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete transaction.");
    }
  }

  async function handleDeleteCategory(category: LocalCategory) {
    if (!window.confirm(`Delete "${category.name}"? Existing transactions and budgets will keep their records.`)) return;
    setActionError(null);
    try {
      await deleteCategory(userId, category.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete category.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{filteredTransactions.length} transactions</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCategoryForm({ open: true, editing: null })}>Add category</Button>
          <Button variant="outline" onClick={() => setShowCategories((visible) => !visible)}>
            {showCategories ? "Hide categories" : "Manage categories"}
          </Button>
          <Button variant="outline" onClick={() => setShowTxForm({ open: true, editing: null, kind: "income" })}> <Plus /> Income</Button>
          <Button onClick={() => setShowTxForm({ open: true, editing: null, kind: "expense" })}><Plus /> Expense</Button>
        </div>
      </div>

      <div className="grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search transactions"
          aria-label="Search transactions"
          className="rounded-lg border bg-background px-3 py-2 text-sm lg:col-span-1"
        />
        <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value as "all" | FinanceKind)} className="rounded-lg border bg-background px-3 py-2 text-sm">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expenses</option>
        </select>
        <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-lg border bg-background px-3 py-2 text-sm">
          <option value="all">All categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} aria-label="Start date" className="rounded-lg border bg-background px-3 py-2 text-sm" />
        <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} aria-label="End date" className="rounded-lg border bg-background px-3 py-2 text-sm" />
      </div>

      <section className="rounded-xl border bg-card p-3">
        <p className="mb-3 text-xs font-medium text-muted-foreground">Spending calendar</p>
        <div className="grid grid-cols-7 gap-1">
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
            <div key={`${day}-${index}`} className="pb-1 text-center text-[9px] text-muted-foreground">{day}</div>
          ))}
          {Array.from({ length: 35 }, (_, index) => {
            const now = new Date();
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const day = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - monthStart.getDay() + index);
            const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
            const spent = transactions
              .filter((transaction) => transaction.kind === "expense" && transaction.occurred_on === key)
              .reduce((total, transaction) => total + Number(transaction.amount), 0);
            return (
              <div key={key} className={`min-h-12 rounded-md border p-1 text-right ${day.getMonth() !== monthStart.getMonth() ? "opacity-40" : ""} ${spent > 0 ? "border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/5" : "border-white/5"}`}>
                <span className="text-[9px] text-muted-foreground">{day.getDate()}</span>
                {spent > 0 && <p className="mt-2 truncate text-[9px] font-medium text-[var(--accent-primary)]">{defaultCurrency} {spent.toFixed(0)}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}

      {showCategories && (
        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-medium">Categories ({categories.length})</h2>
          </div>
          {categories.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No categories yet. Add one to organize your transactions.</p>
          ) : (
            <ul className="divide-y">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <div>
                    <span className="text-sm font-medium">{category.name}</span>
                    <span className="ml-2 text-xs capitalize text-muted-foreground">{category.kind}</span>
                  </div>
                  <div className="flex">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${category.name}`}
                      title="Edit category"
                      onClick={() => setCategoryForm({ open: true, editing: category })}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${category.name}`}
                      title="Delete category"
                      onClick={() => void handleDeleteCategory(category)}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {filteredTransactions.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {filteredTransactions.map((t) => (
            <li key={t.id} className="flex justify-between items-center p-3 text-sm">
              <div>
                <span className="font-medium">{t.category_id ? catById.get(t.category_id)?.name || "Unknown" : "Uncategorised"}</span>
                <span className="ml-2 text-xs text-muted-foreground">{t.occurred_on}</span>
                {t.notes && <p className="mt-1 text-xs text-muted-foreground">{t.notes}</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className={t.kind === "income" ? "text-green-700" : "text-red-700"}>
                  {t.kind === "income" ? "+" : "-"}{t.currency} {Number(t.amount).toFixed(2)}
                </span>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Edit transaction"
                    title="Edit transaction"
                    onClick={() => setShowTxForm({ open: true, editing: t, kind: t.kind })}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete transaction"
                    title="Delete transaction"
                    onClick={() => void handleDelete(t)}
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showTxForm.open && (
        <TransactionFormDialog
          key={showTxForm.editing?.id ?? "new"}
          userId={userId}
          defaultCurrency={defaultCurrency}
          categories={categories}
          initial={showTxForm.editing}
          initialKind={showTxForm.kind}
          onClose={() => setShowTxForm({ open: false, editing: null, kind: "expense" })}
        />
      )}
      {categoryForm.open && (
        <CategoryFormDialog
          key={categoryForm.editing?.id ?? "new"}
          userId={userId}
          initial={categoryForm.editing}
          onClose={() => setCategoryForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}