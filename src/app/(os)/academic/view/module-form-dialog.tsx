"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { Module } from "@/lib/schemas/academic";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function ModuleFormDialog({
  onClose,
  initial,
  userId,
  courseId,
}: {
  onClose: () => void;
  initial: Module | null;
  userId: string;
  courseId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!initial) {
        const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
        const mod = {
          id, user_id: userId, course_id: courseId, title: title.trim(), description: null, order_index: 0,
          deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          _sync_status: "pending" as const,
        };
        await db.transaction("rw", db.modules, db.sync_queue, async () => {
          await db.modules.add(mod);
          await db.sync_queue.add({ type: "CREATE", table: "modules", payload: mod, timestamp: Date.now() });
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
    <Modal open onClose={onClose} title={initial ? "Edit module" : "New module"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}