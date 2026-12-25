"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { createFlashcard, reviewFlashcard } from "@/lib/local-db/flashcard-repository";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/desktop/dialog";
import { Plus } from "lucide-react";

export function FlashcardReviewPanel({ userId }: { userId: string }) {
  const [revealed, setRevealed] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [now] = useState(() => Date.now());
  const [currentTime, setCurrentTime] = useState(now);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const cards = useLiveQuery(
    () =>
      db.flashcards
        .where("user_id")
        .equals(userId)
        .filter(
          (card) =>
            card._sync_status !== "deleted" &&
            !card.deleted_at
        )
        .sortBy("due_at"),
    [userId],
    []
  );
  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const dueCards = cards.filter(
    (item) => new Date(item.due_at).getTime() <= currentTime
  );
  const card = dueCards[0];
  const rate = useCallback(async (rating: "again" | "hard" | "good" | "easy") => {
    if (!card) return;
    await reviewFlashcard(userId, card.id, rating);
    setRevealed(false);
  }, [card, userId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (showCreate) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (!revealed && event.code === "Space" && card) {
        event.preventDefault();
        setRevealed(true);
        return;
      }
      if (!revealed) return;
      const ratings = ["again", "hard", "good", "easy"] as const;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < ratings.length) {
        event.preventDefault();
        void rate(ratings[index]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed, showCreate, card, rate]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      await createFlashcard(userId, { front, back });
      setFront("");
      setBack("");
      setShowCreate(false);
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Could not create flashcard"
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <GlassCard className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Flashcard review</h2>
        <span className="text-xs text-muted-foreground">{dueCards.length} due</span>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        {cards.length} {cards.length === 1 ? "card" : "cards"} in your deck
      </p>
      {!card ? (
        <p className="text-xs text-muted-foreground">No cards are due right now.</p>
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
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="w-full rounded-md border px-3 py-2 text-xs hover:bg-accent"
              >
                Reveal answer
              </button>
              <p className="text-center text-[10px] text-muted-foreground">
                Press Space to reveal
              </p>
            </div>
          ) : (
            <div className="space-y-2">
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
              <p className="text-center text-[10px] text-muted-foreground">
                Keys 1–4: Again, Hard, Good, Easy
              </p>
            </div>
          )}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4 w-full"
        onClick={() => {
          setCreateError(null);
          setShowCreate(true);
        }}
      >
        <Plus data-icon="inline-start" />
        Create flashcard
      </Button>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create a flashcard"
        size="wide"
      >
        <form className="space-y-4" onSubmit={(event) => void handleCreate(event)}>
          <p className="text-sm text-muted-foreground">
            Add a question and answer directly to your study deck. No note required.
          </p>
          {createError && (
            <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {createError}
            </p>
          )}
          <label className="block text-xs font-medium">
            Question
            <textarea
              required
              value={front}
              onChange={(event) => setFront(event.target.value)}
              rows={4}
              placeholder="What do you want to remember?"
              className="mt-1 w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6"
            />
          </label>
          <label className="block text-xs font-medium">
            Answer
            <textarea
              required
              value={back}
              onChange={(event) => setBack(event.target.value)}
              rows={6}
              placeholder="Write the answer..."
              className="mt-1 w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreate(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Add to deck"}
            </Button>
          </div>
        </form>
      </Modal>
    </GlassCard>
  );
}
