"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createReflection,
  updateReflection,
} from "@/lib/queries/spiritual";
import type { SpiritualReflection } from "@/lib/schemas/spiritual";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function ReflectionFormDialog({
  onClose,
  initial,
  defaultDate,
}: {
  onClose: () => void;
  initial: SpiritualReflection | null;
  defaultDate: string;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [reflectionDate, setReflectionDate] = useState(
    initial?.reflection_date ?? defaultDate
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [scriptureRef, setScriptureRef] = useState(
    initial?.scripture_reference ?? ""
  );

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["spiritual-reflections"] });

  const createMut = useMutation({
    mutationFn: createReflection,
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
      input: Parameters<typeof updateReflection>[1];
    }) => updateReflection(id, input),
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
      reflection_date: reflectionDate,
      title: title.trim(),
      content,
      scripture_reference: scriptureRef.trim() || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit reflection" : "New reflection"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Date</label>
          <input
            type="date"
            required
            value={reflectionDate}
            onChange={(e) => setReflectionDate(e.target.value)}
            disabled={!!initial}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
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
          <label className="text-xs font-medium">
            Scripture reference (optional)
          </label>
          <input
            value={scriptureRef}
            onChange={(e) => setScriptureRef(e.target.value)}
            placeholder="e.g. Psalm 23"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Reflection</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            placeholder="What are you noticing? What is God teaching you?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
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