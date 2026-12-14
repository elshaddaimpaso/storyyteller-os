"use client";

import { useState } from "react";
import type { LocalReview } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";
import { ReviewFormDialog } from "./review-form-dialog";

export function ReviewsTab({
  userId,
  today,
  reviews,
}: {
  userId: string;
  today: string;
  reviews: LocalReview[];
}) {
  const [form, setForm] = useState<{
    open: boolean;
    editing: LocalReview | null;
    defaultDate: string;
  }>({ open: false, editing: null, defaultDate: today });

  const todayReview = reviews.find((r) => r.review_date === today);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {reviews.length} review{reviews.length === 1 ? "" : "s"}
        </p>
        <Button
          onClick={() => setForm({ open: true, editing: todayReview ?? null, defaultDate: today })}
        >
          {todayReview ? "Edit today's review" : "Record today's review"}
        </Button>
      </div>

      {reviews.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No reviews yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">
                    {new Date(r.review_date + "T00:00:00").toLocaleDateString(undefined, {
                      weekday: "long", month: "long", day: "numeric", year: "numeric",
                    })}
                  </div>
                  {(r.mood != null || r.energy != null) && (
                    <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                      {r.mood != null && <span>Mood {r.mood}/5</span>}
                      {r.energy != null && <span>Energy {r.energy}/5</span>}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button onClick={() => setForm({ open: true, editing: r, defaultDate: r.review_date })} className="text-muted-foreground hover:text-foreground">Edit</button>
                </div>
              </div>
              {r.went_well && (
                <div className="mt-2 text-xs">
                  <span className="font-medium text-muted-foreground">Went well: </span>
                  <span className="whitespace-pre-wrap">{r.went_well}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {form.open && (
        <ReviewFormDialog
          key={form.editing?.id ?? `new-${form.defaultDate}`}
          userId={userId}
          initial={form.editing}
          defaultDate={form.defaultDate}
          onClose={() => setForm({ open: false, editing: null, defaultDate: today })}
        />
      )}
    </div>
  );
}