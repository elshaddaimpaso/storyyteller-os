"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReview, updateReview } from "@/lib/queries/accountability";
import type { DailyReview } from "@/lib/schemas/accountability";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function ReviewFormDialog({
  onClose,
  initial,
  defaultDate,
}: {
  onClose: () => void;
  initial: DailyReview | null;
  defaultDate: string;
}) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [reviewDate, setReviewDate] = useState(initial?.review_date ?? defaultDate);
  const [mood, setMood] = useState<number | null>(initial?.mood ?? null);
  const [energy, setEnergy] = useState<number | null>(initial?.energy ?? null);
  const [wentWell, setWentWell] = useState(initial?.went_well ?? "");
  const [wentPoorly, setWentPoorly] = useState(initial?.went_poorly ?? "");
  const [tomorrow, setTomorrow] = useState(initial?.tomorrow_priorities ?? "");
  const [reflection, setReflection] = useState(initial?.free_reflection ?? "");

  const invalidate = () => qc.invalidateQueries({ queryKey: ["reviews"] });

  const createMut = useMutation({
    mutationFn: createReview,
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
      input: Parameters<typeof updateReview>[1];
    }) => updateReview(id, input),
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
      review_date: reviewDate,
      mood,
      energy,
      went_well: wentWell.trim() || null,
      went_poorly: wentPoorly.trim() || null,
      tomorrow_priorities: tomorrow.trim() || null,
      free_reflection: reflection.trim() || null,
    };
    if (initial) updateMut.mutate({ id: initial.id, input });
    else createMut.mutate(input);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit review" : "Record review"}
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
            value={reviewDate}
            onChange={(e) => setReviewDate(e.target.value)}
            disabled={!!initial}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Scale
            label="Mood"
            value={mood}
            onChange={setMood}
          />
          <Scale
            label="Energy"
            value={energy}
            onChange={setEnergy}
          />
        </div>

        <div>
          <label className="text-xs font-medium">Went well</label>
          <textarea
            value={wentWell}
            onChange={(e) => setWentWell(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Went poorly</label>
          <textarea
            value={wentPoorly}
            onChange={(e) => setWentPoorly(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Tomorrow&apos;s priorities</label>
          <textarea
            value={tomorrow}
            onChange={(e) => setTomorrow(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-xs font-medium">Free reflection</label>
          <textarea
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            rows={4}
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

function Scale({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
}) {
  return (
    <div>
      <label className="text-xs font-medium">{label}</label>
      <div className="mt-1 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? null : n)}
            className={`flex-1 rounded-md border py-1.5 text-xs transition-colors ${
              value === n
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}