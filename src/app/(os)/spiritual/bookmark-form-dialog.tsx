"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createBookmark,
  updateBookmark,
} from "@/lib/queries/spiritual";
import type {
  ScriptureBookmark,
  MemorizationStatus,
} from "@/lib/schemas/spiritual";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function BookmarkFormDialog({
  onClose,
  initial,
}: {
  onClose: () => void;
  initial: ScriptureBookmark | null;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [translation, setTranslation] = useState(initial?.translation ?? "");
  const [scriptureText, setScriptureText] = useState(
    initial?.scripture_text ?? ""
  );
  const [interpretation, setInterpretation] = useState(
    initial?.interpretation ?? ""
  );
  const [questions, setQuestions] = useState(initial?.questions ?? "");
  const [conclusions, setConclusions] = useState(initial?.conclusions ?? "");
  const [memStatus, setMemStatus] = useState<MemorizationStatus>(
    initial?.memorization_status ?? "not_started"
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ["bookmarks"] });

  const createMut = useMutation({
    mutationFn: createBookmark,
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
      input: Parameters<typeof updateBookmark>[1];
    }) => updateBookmark(id, input),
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
      reference: reference.trim(),
      translation: translation.trim() || null,
      scripture_text: scriptureText.trim() || null,
      interpretation: interpretation.trim() || null,
      questions: questions.trim() || null,
      conclusions: conclusions.trim() || null,
      memorization_status: memStatus,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit bookmark" : "New Scripture bookmark"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-medium">Reference</label>
            <input
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. John 3:16"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Translation</label>
            <input
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              placeholder="ESV"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Scripture text</label>
          <textarea
            value={scriptureText}
            onChange={(e) => setScriptureText(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Interpretation</label>
          <textarea
            value={interpretation}
            onChange={(e) => setInterpretation(e.target.value)}
            rows={2}
            placeholder="What is this saying?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Questions</label>
          <textarea
            value={questions}
            onChange={(e) => setQuestions(e.target.value)}
            rows={2}
            placeholder="What am I still wondering about?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Conclusions</label>
          <textarea
            value={conclusions}
            onChange={(e) => setConclusions(e.target.value)}
            rows={2}
            placeholder="What am I taking away?"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Memorization</label>
          <select
            value={memStatus}
            onChange={(e) => setMemStatus(e.target.value as MemorizationStatus)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="not_started">Not started</option>
            <option value="learning">Learning</option>
            <option value="memorized">Memorized</option>
          </select>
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