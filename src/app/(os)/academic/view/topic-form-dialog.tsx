"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db, type LocalTopic } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { Topic, TopicStatus } from "@/lib/schemas/academic";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function TopicFormDialog({
  onClose,
  initial,
  userId,
  moduleId,
}: {
  onClose: () => void;
  initial: Topic | null;
  userId: string;
  moduleId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [status, setStatus] = useState<TopicStatus>(initial?.status ?? "not_started");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!initial) {
        const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
        
        // FIX: Explicitly type the object as LocalTopic
        const topic: LocalTopic = {
          id,
          user_id: userId,
          module_id: moduleId,
          title: title.trim(),
          description: null,
          status,
          difficulty: "medium", // Now strictly typed
          order_index: 0,
          deleted_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _sync_status: "pending",
        };

        await db.transaction("rw", db.topics, db.sync_queue, async () => {
          await db.topics.add(topic);
          await db.sync_queue.add({ type: "CREATE", table: "topics", payload: topic, timestamp: Date.now() });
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
    <Modal open onClose={onClose} title={initial ? "Edit topic" : "New topic"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as TopicStatus)} className="mt-1 w-full rounded border p-2 text-sm">
            <option value="not_started">Not started</option>
            <option value="in_progress">In progress</option>
            <option value="needs_review">Needs review</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}