"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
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
  const [showTxForm, setShowTxForm] = useState<{ open: boolean; editing: LocalTransaction | null }>({ open: false, editing: null });
  const [showCategories, setShowCategories] = useState(false);
  const [categoryForm, setCategoryForm] = useState<{ open: boolean; editing: LocalCategory | null }>({ open: false, editing: null });
  const [actionError, setActionError] = useState<string | null>(null);

  const catById = new Map(categories.map((c) => [c.id, c]));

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
        <p className="text-sm text-muted-foreground">{transactions.length} transactions</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCategoryForm({ open: true, editing: null })}>Add category</Button>
          <Button variant="outline" onClick={() => setShowCategories((visible) => !visible)}>
            {showCategories ? "Hide categories" : "Manage categories"}
          </Button>
          <Button onClick={() => setShowTxForm({ open: true, editing: null })}>New transaction</Button>
        </div>
      </div>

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

      {transactions.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {transactions.map((t) => (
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
                    onClick={() => setShowTxForm({ open: true, editing: t })}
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
          onClose={() => setShowTxForm({ open: false, editing: null })}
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