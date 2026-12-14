"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LocalCategory } from "@/lib/local-db/db";
import {
  createCategory,
  updateCategory,
} from "@/lib/local-db/finance-repository";
import type { FinanceKind } from "@/lib/schemas/finance";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function CategoryFormDialog({
  onClose,
  userId,
  initial,
}: {
  onClose: () => void;
  userId: string;
  initial: LocalCategory | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState(initial?.name ?? "");
  const [kind, setKind] = useState<FinanceKind>(initial?.kind ?? "expense");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Enter a category name.");
      return;
    }

    setSubmitting(true);
    try {
      if (initial) {
        await updateCategory(userId, initial.id, { name: trimmedName, kind });
      } else {
        await createCategory(userId, { name: trimmedName, kind });
      }
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit category" : "New category"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Name</label>
          <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Kind</label>
          <select value={kind} onChange={(e) => setKind(e.target.value as FinanceKind)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" disabled={submitting}>{submitting ? "Saving..." : "Save"}</Button>
        </div>
      </form>
    </Modal>
  );
}