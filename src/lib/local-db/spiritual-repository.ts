import { db, type LocalPrayer } from "./db";
import { syncNow } from "./sync";
import type { PrayerInput } from "@/lib/schemas/spiritual";

function genUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function togglePrayerStatus(userId: string, id: string, answered: boolean) {
  const prayer = await db.prayers.get(id);
  if (!prayer) return;

  const updated: LocalPrayer = {
    ...prayer,
    answered,
    answered_at: answered ? new Date().toISOString() : null,
    _sync_status: "pending",
  };

  await db.transaction("rw", db.prayers, db.sync_queue, async () => {
    await db.prayers.put(updated);
    await db.sync_queue.add({ type: "UPDATE", table: "prayers", payload: updated, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function createPrayer(userId: string, input: PrayerInput) {
  const prayer: LocalPrayer = {
    id: genUUID(), user_id: userId, ...input, 
    answered_at: input.answered ? new Date().toISOString() : null,
    answered_note: input.answered_note || null, body: input.body || null,
    deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };

  await db.transaction("rw", db.prayers, db.sync_queue, async () => {
    await db.prayers.add(prayer);
    await db.sync_queue.add({ type: "CREATE", table: "prayers", payload: prayer, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}