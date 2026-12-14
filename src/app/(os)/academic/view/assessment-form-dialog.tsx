"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createAssessment, updateAssessment } from "@/lib/queries/academic";
import type { Assessment, AssessmentKind } from "@/lib/schemas/academic";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AssessmentFormDialog({
  courseId,
  initial,
  onClose,
  onSaved,
}: {
  courseId: string;
  initial: Assessment | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [kind, setKind] = useState<AssessmentKind>(initial?.kind ?? "test");
  const [scheduledAt, setScheduledAt] = useState(
    toLocalInput(initial?.scheduled_at ?? null)
  );
  const [maxScore, setMaxScore] = useState(
    initial?.max_score != null ? String(initial.max_score) : ""
  );
  const [score, setScore] = useState(
    initial?.score != null ? String(initial.score) : ""
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["course-tree", courseId] });

  const createMut = useMutation({
    mutationFn: (input: Parameters<typeof createAssessment>[1]) =>
      createAssessment(courseId, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      onSaved?.();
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
      input: Parameters<typeof updateAssessment>[1];
    }) => updateAssessment(id, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      onSaved?.();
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
      kind,
      scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      max_score: maxScore ? Number(maxScore) : null,
      score: score ? Number(score) : null,
      notes: notes.trim() || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit assessment" : "New assessment"}>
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
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Kind</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as AssessmentKind)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="quiz">Quiz</option>
              <option value="test">Test</option>
              <option value="exam">Exam</option>
              <option value="assignment">Assignment</option>
              <option value="practical">Practical</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium">Scheduled</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Score</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Max score</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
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