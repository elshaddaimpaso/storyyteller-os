"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { FinanceKind } from "@/lib/schemas/finance";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function CategoryFormDialog({ onClose, userId }: { onClose: () => void; userId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<FinanceKind>("expense");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
      const cat = {
        id, user_id: userId, name: name.trim(), kind,
        deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        _sync_status: "pending" as const,
      };
      await db.transaction("rw", db.finance_categories, db.sync_queue, async () => {
        await db.finance_categories.add(cat);
        await db.sync_queue.add({ type: "CREATE", table: "finance_categories", payload: cat, timestamp: Date.now() });
      });
      syncNow(userId).catch(console.error);
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="New category">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Kind</label>
          <select value={kind} onChange={(e) => setKind(e.target.value as FinanceKind)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}