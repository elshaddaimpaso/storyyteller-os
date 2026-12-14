"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { Course } from "@/lib/schemas/academic";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function CourseFormDialog({
  onClose,
  initial,
  userId,
}: {
  onClose: () => void;
  initial: Course | null;
  userId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [code, setCode] = useState(initial?.code ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!initial) {
        const id = crypto.randomUUID ? crypto.randomUUID() : "xxxx-xxxx";
        const course = {
          id, user_id: userId, title: title.trim(), code: code.trim() || null, description: null,
          deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          _sync_status: "pending" as const,
        };
        await db.transaction("rw", db.courses, db.sync_queue, async () => {
          await db.courses.add(course);
          await db.sync_queue.add({ type: "CREATE", table: "courses", payload: course, timestamp: Date.now() });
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
    <Modal open onClose={onClose} title={initial ? "Edit course" : "New course"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Code</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}