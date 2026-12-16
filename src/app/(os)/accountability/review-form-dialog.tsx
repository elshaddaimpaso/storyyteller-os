"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveReview } from "@/lib/local-db/accountability-repository";
import type { LocalReview } from "@/lib/local-db/db";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

export function ReviewFormDialog({
  onClose,
  initial,
  defaultDate,
  userId,
  draft,
}: {
  onClose: () => void;
  initial: LocalReview | null;
  defaultDate: string;
  userId: string;
  draft?: {
    wentWell: string;
    wentPoorly: string;
    tomorrowPriorities: string;
    freeReflection: string;
  } | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewDate, setReviewDate] = useState(initial?.review_date ?? defaultDate);
  const [mood, setMood] = useState<number | null>(initial?.mood ?? null);
  const [energy, setEnergy] = useState<number | null>(initial?.energy ?? null);
  const [wentWell, setWentWell] = useState(initial?.went_well ?? draft?.wentWell ?? "");
  const [wentPoorly, setWentPoorly] = useState(initial?.went_poorly ?? draft?.wentPoorly ?? "");
  const [tomorrow, setTomorrow] = useState(initial?.tomorrow_priorities ?? draft?.tomorrowPriorities ?? "");
  const [reflection, setReflection] = useState(initial?.free_reflection ?? draft?.freeReflection ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await saveReview(userId, {
        review_date: reviewDate,
        mood,
        energy,
        went_well: wentWell.trim() || null,
        went_poorly: wentPoorly.trim() || null,
        tomorrow_priorities: tomorrow.trim() || null,
        free_reflection: reflection.trim() || null,
      });
      onClose();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit review" : "Record review"}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div>
          <label className="text-xs font-medium">Date</label>
          <input type="date" required value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} disabled={!!initial} className="mt-1 w-full rounded border p-2 text-sm disabled:opacity-50" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Mood (1-5)</label>
            <input type="number" min="1" max="5" value={mood || ""} onChange={(e) => setMood(Number(e.target.value) || null)} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium">Energy (1-5)</label>
            <input type="number" min="1" max="5" value={energy || ""} onChange={(e) => setEnergy(Number(e.target.value) || null)} className="mt-1 w-full rounded border p-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium">Went well</label>
          <textarea value={wentWell} onChange={(e) => setWentWell(e.target.value)} rows={2} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Went poorly</label>
          <textarea value={wentPoorly} onChange={(e) => setWentPoorly(e.target.value)} rows={2} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Tomorrow Priorities</label>
          <textarea value={tomorrow} onChange={(e) => setTomorrow(e.target.value)} rows={2} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-medium">Free Reflection</label>
          <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} rows={2} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
}