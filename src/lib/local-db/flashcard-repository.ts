import { db, type LocalFlashcard } from "./db";
import { syncNow } from "./sync";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const random = (Math.random() * 16) | 0;
    const value = character === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function createFlashcard(
  userId: string,
  input: { front: string; back: string; noteId?: string | null }
) {
  const front = input.front.trim();
  const back = input.back.trim();
  if (!front || !back) {
    throw new Error("Question and answer are required");
  }

  const now = new Date().toISOString();
  const card: LocalFlashcard = {
    id: generateUUID(),
    user_id: userId,
    note_id: input.noteId ?? null,
    front,
    back,
    interval_days: 1,
    ease_factor: 2.5,
    repetitions: 0,
    due_at: now,
    deleted_at: null,
    created_at: now,
    updated_at: now,
    _sync_status: "pending",
  };

  await db.transaction("rw", db.flashcards, db.sync_queue, async () => {
    await db.flashcards.add(card);
    await db.sync_queue.add({
      type: "CREATE",
      table: "flashcards",
      payload: card,
      timestamp: Date.now(),
      status: "pending",
      attempts: 0,
    });
  });
  syncNow(userId).catch(console.error);
  return card;
}

export async function reviewFlashcard(
  userId: string,
  cardId: string,
  rating: "again" | "hard" | "good" | "easy"
) {
  const existing = await db.flashcards.get(cardId);
  if (!existing) return;

  const intervals: Record<typeof rating, number> = {
    again: 1,
    hard: 2,
    good: 4,
    easy: 7,
  };
  const repetitions =
    rating === "again" ? 0 : existing.repetitions + 1;
  const intervalDays =
    rating === "again"
      ? 1
      : rating === "hard"
        ? Math.max(2, existing.interval_days + 1)
        : rating === "good"
          ? Math.max(4, Math.round(existing.interval_days * existing.ease_factor))
          : Math.max(7, Math.round(existing.interval_days * existing.ease_factor * 1.3));
  const easeFactor = Math.max(
    1.3,
    existing.ease_factor +
      (rating === "again"
        ? -0.2
        : rating === "hard"
          ? -0.15
          : rating === "good"
            ? 0.1
            : 0.15)
  );
  const due = new Date();
  due.setDate(due.getDate() + intervals[rating] + (rating === "again" ? 0 : intervalDays - intervals[rating]));

  const updated: LocalFlashcard = {
    ...existing,
    interval_days: intervalDays,
    ease_factor: easeFactor,
    repetitions,
    due_at: due.toISOString(),
    updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };
  await db.transaction("rw", db.flashcards, db.sync_queue, async () => {
    await db.flashcards.put(updated);
    await db.sync_queue.add({
      type: "UPDATE",
      table: "flashcards",
      payload: updated,
      timestamp: Date.now(),
      status: "pending",
      attempts: 0,
    });
  });
  syncNow(userId).catch(console.error);
}
