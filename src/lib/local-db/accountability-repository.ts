import { db, type LocalReview, type LocalHabitLog } from "./db";
import { syncNow } from "./sync";
import type { DailyReviewInput, HabitLogInput } from "@/lib/schemas/accountability";

function genUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function saveReview(userId: string, input: DailyReviewInput) {
  const existing = await db.daily_reviews.where({ review_date: input.review_date }).first();
  const id = existing?.id || genUUID();
  const now = new Date().toISOString();
  
  const review: LocalReview = {
    id, user_id: userId, ...input, 
    mood: input.mood || null, energy: input.energy || null,
    went_well: input.went_well || null, went_poorly: input.went_poorly || null,
    tomorrow_priorities: input.tomorrow_priorities || null, free_reflection: input.free_reflection || null,
    deleted_at: null, created_at: existing?.created_at || now, updated_at: now,
    _sync_status: "pending",
  };

  await db.transaction("rw", db.daily_reviews, db.sync_queue, async () => {
    await db.daily_reviews.put(review);
    await db.sync_queue.add({ type: existing ? "UPDATE" : "CREATE", table: "daily_reviews", payload: review, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function upsertHabitLog(userId: string, input: HabitLogInput) {
  const existing = await db.habit_logs.where({ habit_id: input.habit_id, log_date: input.log_date }).first();
  const id = existing?.id || genUUID();
  
  if (input.count === 0 && existing) {
    await db.transaction("rw", db.habit_logs, db.sync_queue, async () => {
      await db.habit_logs.update(id, { _sync_status: "deleted" });
      await db.sync_queue.add({ type: "DELETE", table: "habit_logs", payload: { id }, timestamp: Date.now() });
    });
    return syncNow(userId).catch(console.error);
  }

  const log: LocalHabitLog = {
    id, user_id: userId, habit_id: input.habit_id, log_date: input.log_date,
    count: input.count, notes: input.notes || null,
    created_at: existing?.created_at || new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.habit_logs, db.sync_queue, async () => {
    await db.habit_logs.put(log);
    await db.sync_queue.add({ type: existing ? "UPDATE" : "CREATE", table: "habit_logs", payload: log, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteHabit(userId: string, id: string) {
  const now = new Date().toISOString();

  await db.transaction("rw", db.habits, db.sync_queue, async () => {
    const existing = await db.habits.get(id);
    if (!existing || existing.user_id !== userId) throw new Error("Habit not found.");

    await db.habits.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({
      type: "DELETE",
      table: "habits",
      payload: { id },
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}