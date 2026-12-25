"use client";

import { useState } from "react";
import { createMilestone, updateMilestone } from "@/lib/local-db/projects-repository";
import type { Milestone } from "@/lib/schemas/projects";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function MilestoneFormDialog({
  onClose,
  initial,
  userId,
  projectId,
}: {
  onClose: () => void;
  initial: Milestone | null;
  userId: string;
  projectId: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [dueOn, setDueOn] = useState(initial?.due_on ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const input = {
        title: title.trim(),
        description: initial?.description ?? null,
        due_on: dueOn || null,
        order_index: initial?.order_index ?? 0,
      };
      if (initial) await updateMilestone(userId, initial.id, input);
      else await createMilestone(userId, projectId, input);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit milestone" : "New milestone"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Due Date</label>
          <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}