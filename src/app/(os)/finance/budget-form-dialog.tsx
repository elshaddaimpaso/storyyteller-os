"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createBudget,
  updateBudget,
} from "@/lib/queries/finance";
import type {
  FinanceCategory,
  BudgetWithSpent,
} from "@/lib/schemas/finance";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function BudgetFormDialog({
  onClose,
  initial,
  currentMonth,
  defaultCurrency,
  categories,
}: {
  onClose: () => void;
  initial: BudgetWithSpent | null;
  currentMonth: string;
  defaultCurrency: string;
  categories: FinanceCategory[];
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState(
    initial?.category_id ?? categories[0]?.id ?? ""
  );
  const [limit, setLimit] = useState(
    initial ? String(Number(initial.limit_amount)) : ""
  );
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["budgets", currentMonth] });

  const createMut = useMutation({
    mutationFn: createBudget,
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });
  const updateMut = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Parameters<typeof updateBudget>[1];
    }) => updateBudget(id, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      invalidate();
      onClose();
    },
  });

  const submitting = createMut.isPending || updateMut.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = Number(limit);
    if (!Number.isFinite(amt) || amt < 0) {
      return setError("Limit must be a non-negative number.");
    }
    const input = {
      category_id: categoryId,
      month: currentMonth,
      limit_amount: amt,
      currency: currency.trim().toUpperCase(),
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit budget" : "New budget"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Category</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={!!initial}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-medium">Monthly limit</label>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Currency</label>
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}