"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { reviewFlashcard } from "@/lib/local-db/flashcard-repository";
import { GlassCard } from "@/components/ui/glass-card";

export function FlashcardReviewPanel({ userId }: { userId: string }) {
  const [revealed, setRevealed] = useState(false);
  const cards = useLiveQuery(
    () =>
      db.flashcards
        .where("user_id")
        .equals(userId)
        .filter(
          (card) =>
            card._sync_status !== "deleted" &&
            !card.deleted_at &&
            new Date(card.due_at).getTime() <= Date.now()
        )
        .sortBy("due_at"),
    [userId],
    []
  );
  const card = cards[0];

  async function rate(rating: "again" | "hard" | "good" | "easy") {
    if (!card) return;
    await reviewFlashcard(userId, card.id, rating);
    setRevealed(false);
  }

  return (
    <GlassCard className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Flashcard review</h2>
        <span className="text-xs text-muted-foreground">{cards.length} due</span>
      </div>
      {!card ? (
        <p className="text-xs text-muted-foreground">
          No cards are due. Create flashcards from notes to start reviewing.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border bg-background/40 p-3">
            <p className="text-xs text-muted-foreground">Question</p>
            <p className="mt-1 text-sm font-medium">{card.front}</p>
            {revealed && (
              <>
                <p className="mt-3 text-xs text-muted-foreground">Answer</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{card.back}</p>
              </>
            )}
          </div>
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full rounded-md border px-3 py-2 text-xs hover:bg-accent"
            >
              Reveal answer
            </button>
          ) : (
            <div className="grid grid-cols-4 gap-1">
              {([
                ["again", "Again"],
                ["hard", "Hard"],
                ["good", "Good"],
                ["easy", "Easy"],
              ] as const).map(([rating, label]) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => void rate(rating)}
                  className="rounded-md border px-1 py-2 text-xs hover:bg-accent"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}
