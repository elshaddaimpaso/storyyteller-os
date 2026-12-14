"use client";

import { useState } from "react";
import {
  createBudget,
  updateBudget,
} from "@/lib/local-db/finance-repository";
import type { LocalBudget, LocalCategory } from "@/lib/local-db/db";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function BudgetFormDialog({
  userId,
  onClose,
  initial,
  currentMonth,
  defaultCurrency,
  categories,
}: {
  userId: string;
  onClose: () => void;
  initial: LocalBudget | null;
  currentMonth: string;
  defaultCurrency: string;
  categories: LocalCategory[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [categoryId, setCategoryId] = useState(
    initial?.category_id ?? categories[0]?.id ?? ""
  );
  const [limit, setLimit] = useState(
    initial ? String(Number(initial.limit_amount)) : ""
  );
  const [currency, setCurrency] = useState(initial?.currency ?? defaultCurrency);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = Number(limit);
    if (!Number.isFinite(amt) || amt < 0) {
      return setError("Limit must be a non-negative number.");
    }
    if (!categoryId) return setError("Choose a category.");
    if (!currency.trim()) return setError("Enter a currency.");

    const input = {
      category_id: categoryId,
      month: currentMonth,
      limit_amount: amt,
      currency: currency.trim().toUpperCase(),
    };
    setSubmitting(true);
    try {
      if (initial) await updateBudget(userId, initial.id, input);
      else await createBudget(userId, input);
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Failed to save budget.");
    } finally {
      setSubmitting(false);
    }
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
            required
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
              required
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