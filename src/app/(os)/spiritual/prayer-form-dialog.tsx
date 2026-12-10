"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPrayer, updatePrayer } from "@/lib/queries/spiritual";
import type { Prayer, PrayerCategory } from "@/lib/schemas/spiritual";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

const categories: PrayerCategory[] = [
  "praise",
  "thanksgiving",
  "confession",
  "supplication",
  "intercession",
  "other",
];

export function PrayerFormDialog({
  onClose,
  initial,
}: {
  onClose: () => void;
  initial: Prayer | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [category, setCategory] = useState<PrayerCategory>(
    initial?.category ?? "other"
  );
  const [answered, setAnswered] = useState(initial?.answered ?? false);
  const [answeredNote, setAnsweredNote] = useState(
    initial?.answered_note ?? ""
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ["prayers"] });

  const createMut = useMutation({
    mutationFn: createPrayer,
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
      input: Parameters<typeof updatePrayer>[1];
    }) => updatePrayer(id, input),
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
      body: body.trim() || null,
      category,
      answered,
      answered_note: answeredNote.trim() || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit prayer" : "New prayer"}>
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
            placeholder="What are you praying for?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PrayerCategory)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium">Prayer</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={answered}
            onChange={(e) => setAnswered(e.target.checked)}
          />
          Answered
        </label>
        {answered && (
          <div>
            <label className="text-xs font-medium">Answered note</label>
            <textarea
              value={answeredNote}
              onChange={(e) => setAnsweredNote(e.target.value)}
              rows={2}
              placeholder="How was it answered?"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        )}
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