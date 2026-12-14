"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { LocalCategory, LocalTransaction } from "@/lib/local-db/db";
import { deleteTransaction } from "@/lib/local-db/finance-repository";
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
  const [showCatForm, setShowCatForm] = useState(false);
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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{transactions.length} transactions</p>
        <div className="flex gap-2">
           <Button variant="outline" onClick={() => setShowCatForm(true)}>Add category</Button>
           <Button onClick={() => setShowTxForm({ open: true, editing: null })} disabled={categories.length === 0}>New transaction</Button>
        </div>
      </div>

      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}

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
      {showCatForm && <CategoryFormDialog userId={userId} onClose={() => setShowCatForm(false)} />}
    </div>
  );
}