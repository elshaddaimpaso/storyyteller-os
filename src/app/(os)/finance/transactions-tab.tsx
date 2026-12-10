"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listTransactions,
  listCategories,
  deleteTransaction,
  deleteCategory,
} from "@/lib/queries/finance";
import type {
  FinanceCategory,
  Transaction,
} from "@/lib/schemas/finance";
import { Button } from "@/components/ui/button";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { CategoryFormDialog } from "./category-form-dialog";

function fmt(amount: string, currency: string): string {
  return `${currency} ${Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function TransactionsTab({
  today,
  defaultCurrency,
  initialCategories,
  initialTransactions,
}: {
  today: string;
  defaultCurrency: string;
  initialCategories: FinanceCategory[];
  initialTransactions: Transaction[];
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [showTxForm, setShowTxForm] = useState<{
    open: boolean;
    editing: Transaction | null;
  }>({ open: false, editing: null });
  const [showCatForm, setShowCatForm] = useState(false);
  const [showCats, setShowCats] = useState(false);

  const { data: transactions = initialTransactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: () => listTransactions(200),
    initialData: initialTransactions,
  });

  // FIXED: queryFn now actually fetches fresh categories
  const { data: categories = initialCategories } = useQuery({
    queryKey: ["finance-categories"],
    queryFn: listCategories,
    initialData: initialCategories,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["transactions"] });
    qc.invalidateQueries({ queryKey: ["finance-categories"] });
    qc.invalidateQueries({ queryKey: ["budgets"] });
    qc.invalidateQueries({ queryKey: ["savings-goals"] });
    // Refresh the server-rendered summary bar
    router.refresh();
  };

  const deleteTx = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: invalidate,
  });
  const deleteCat = useMutation({
    mutationFn: deleteCategory,
    onSuccess: invalidate,
  });

  const catById = new Map(categories.map((c) => [c.id, c]));

  const filtered =
    filter === "all"
      ? transactions
      : transactions.filter((t) => t.kind === filter);

  const grouped = new Map<string, Transaction[]>();
  for (const t of filtered) {
    const key = t.occurred_on.slice(0, 7);
    const arr = grouped.get(key) ?? [];
    arr.push(t);
    grouped.set(key, arr);
  }

  const canCreate = categories.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 text-xs">
          {(["all", "income", "expense"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md border px-2 py-1 ${
                filter === f
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50"
              }`}
            >
              {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <button
            onClick={() => setShowCats((v) => !v)}
            className="rounded-md border px-2 py-1 text-muted-foreground hover:bg-accent/50"
          >
            {showCats ? "Hide categories" : "Manage categories"}
          </button>
        </div>
        <div className="flex gap-2">
          {!canCreate && (
            <Button variant="outline" onClick={() => setShowCatForm(true)}>
              Add category
            </Button>
          )}
          <Button
            onClick={() => setShowTxForm({ open: true, editing: null })}
            disabled={!canCreate}
            title={
              !canCreate ? "Add a category first" : "Create a transaction"
            }
          >
            New transaction
          </Button>
        </div>
      </div>

      {!canCreate && (
        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          You need at least one category before you can record a transaction.
          Click <strong>Add category</strong> above (or{" "}
          <strong>Manage categories</strong> → <strong>+ Add</strong>). Choose{" "}
          <em>Expense</em> for spending, <em>Income</em> for money in.
        </p>
      )}

      {showCats && (
        <section className="rounded-md border bg-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Categories
            </h3>
            <button
              onClick={() => setShowCatForm(true)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              + Add
            </button>
          </div>
          {categories.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No categories. Add one to start recording transactions.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1">
              {categories.map((c) => (
                <li
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2 py-0.5 text-xs"
                >
                  <span className="text-[10px] uppercase text-muted-foreground">
                    {c.kind === "income" ? "IN" : "EX"}
                  </span>
                  {c.name}
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Delete category "${c.name}"? Transactions will be uncategorised.`
                        )
                      )
                        deleteCat.mutate(c.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Delete ${c.name}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {!canCreate
            ? "Add a category first, then record your first transaction."
            : "No transactions yet."}
        </p>
      ) : (
        <div className="space-y-4">
          {Array.from(grouped.entries()).map(([month, list]) => {
            let inc = 0;
            let exp = 0;
            for (const t of list) {
              if (t.kind === "income") inc += Number(t.amount);
              else exp += Number(t.amount);
            }
            return (
              <section key={month}>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {new Date(month + "-01T00:00:00").toLocaleDateString(
                      undefined,
                      { month: "long", year: "numeric" }
                    )}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    +{fmt(inc.toString(), defaultCurrency)} · −
                    {fmt(exp.toString(), defaultCurrency)}
                  </span>
                </div>
                <ul className="divide-y rounded-lg border bg-card">
                  {list.map((t) => {
                    const cat = t.category_id ? catById.get(t.category_id) : null;
                    return (
                      <li key={t.id} className="flex items-start gap-3 p-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium">
                            {cat ? cat.name : "Uncategorised"}
                          </div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {new Date(
                              t.occurred_on + "T00:00:00"
                            ).toLocaleDateString()}
                            {t.notes && ` · ${t.notes}`}
                          </div>
                        </div>
                        <div
                          className={`shrink-0 text-sm font-medium ${
                            t.kind === "income"
                              ? "text-green-700"
                              : "text-red-700"
                          }`}
                        >
                          {t.kind === "income" ? "+" : "−"}
                          {fmt(t.amount, t.currency)}
                        </div>
                        <div className="flex shrink-0 gap-2 text-xs">
                          <button
                            onClick={() =>
                              setShowTxForm({ open: true, editing: t })
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              if (confirm("Delete this transaction?"))
                                deleteTx.mutate(t.id);
                            }}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {showTxForm.open && (
        <TransactionFormDialog
          key={showTxForm.editing?.id ?? "new-tx"}
          today={today}
          defaultCurrency={defaultCurrency}
          categories={categories}
          initial={showTxForm.editing}
          onClose={() => setShowTxForm({ open: false, editing: null })}
        />
      )}
      {showCatForm && (
        <CategoryFormDialog
          key="new-cat"
          onClose={() => setShowCatForm(false)}
        />
      )}
    </div>
  );
}