"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTopic, updateTopic } from "@/lib/queries/academic";
import type {
  Topic,
  TopicStatus,
  TopicDifficulty,
} from "@/lib/schemas/academic";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function TopicFormDialog({
  moduleId,
  initial,
  onClose,
}: {
  moduleId: string;
  initial: Topic | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<TopicStatus>(
    initial?.status ?? "not_started"
  );
  const [difficulty, setDifficulty] = useState<TopicDifficulty>(
    initial?.difficulty ?? "medium"
  );
  const [orderIndex, setOrderIndex] = useState(initial?.order_index ?? 0);

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["course-tree"] });

  const createMut = useMutation({
    mutationFn: (input: Parameters<typeof createTopic>[1]) =>
      createTopic(moduleId, input),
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
      input: Parameters<typeof updateTopic>[1];
    }) => updateTopic(id, input),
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
      status,
      difficulty,
      order_index: Number(orderIndex) || 0,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit topic" : "New topic"}>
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
            <label className="text-xs font-medium">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TopicStatus)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="not_started">Not started</option>
              <option value="in_progress">In progress</option>
              <option value="needs_review">Needs review</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as TopicDifficulty)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Order</label>
          <input
            type="number"
            value={orderIndex}
            onChange={(e) => setOrderIndex(Number(e.target.value))}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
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