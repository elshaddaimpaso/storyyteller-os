"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db, type LocalCommitment } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { CommitmentStatus } from "@/lib/schemas/accountability";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function CommitmentFormDialog({
  onClose,
  initial,
  userId,
}: {
  onClose: () => void;
  initial: LocalCommitment | null;
  userId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [owner, setOwner] = useState(initial?.owner ?? "");
  const [status, setStatus] = useState<CommitmentStatus>(initial?.status ?? "open");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!initial) {
        const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
        const commitment: LocalCommitment = {
          id,
          user_id: userId,
          title: title.trim(),
          description: null,
          owner: owner.trim() || null,
          deadline: null,
          status,
          completed_at: null,
          deleted_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _sync_status: "pending",
        };
        await db.transaction("rw", db.commitments, db.sync_queue, async () => {
          await db.commitments.add(commitment);
          await db.sync_queue.add({ type: "CREATE", table: "commitments", payload: commitment, timestamp: Date.now() });
        });
        syncNow(userId).catch(console.error);
      }
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit commitment" : "New commitment"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Owner</label>
          <input value={owner} onChange={(e) => setOwner(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as CommitmentStatus)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="open">Open</option>
            <option value="done">Done</option>
            <option value="dropped">Dropped</option>
          </select>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}