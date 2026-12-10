"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createMilestone,
  updateMilestone,
} from "@/lib/queries/projects";
import type { Milestone } from "@/lib/schemas/projects";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function MilestoneFormDialog({
  onClose,
  initial,
  projectId,
}: {
  onClose: () => void;
  initial: Milestone | null;
  projectId: string;
}) {
  const qc = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [dueOn, setDueOn] = useState(initial?.due_on ?? "");
  const [order, setOrder] = useState(initial?.order_index ?? 0);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["project-detail", projectId] });
    qc.invalidateQueries({ queryKey: ["projects-with-stats"] });
    router.refresh();
  };

  const createMut = useMutation({
    mutationFn: (input: Parameters<typeof createMilestone>[1]) =>
      createMilestone(projectId, input),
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
      input: Parameters<typeof updateMilestone>[1];
    }) => updateMilestone(id, input),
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
    const input = {
      title: title.trim(),
      description: description.trim() || null,
      due_on: dueOn || null,
      order_index: Number(order) || 0,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit milestone" : "New milestone"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Due</label>
            <input
              type="date"
              value={dueOn}
              onChange={(e) => setDueOn(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Order</label>
            <input
              type="number"
              min="0"
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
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