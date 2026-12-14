import { db, type LocalContact, type LocalFollowUp } from "./db";
import { syncNow } from "./sync";
import type { ContactInput } from "@/lib/schemas/relationships";

function genUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function createContact(userId: string, input: ContactInput) {
  const contact: LocalContact = {
    id: genUUID(), user_id: userId, ...input,
    relationship: input.relationship || null, phone: input.phone || null, email: input.email || null,
    important_date: input.important_date || null, important_date_label: input.important_date_label || null, notes: input.notes || null,
    deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };
  await db.transaction("rw", db.contacts, db.sync_queue, async () => {
    await db.contacts.add(contact);
    await db.sync_queue.add({ type: "CREATE", table: "contacts", payload: contact, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function toggleFollowUpStatus(userId: string, id: string, status: "open" | "done" | "skipped") {
  const existing = await db.follow_ups.get(id);
  if (!existing) return;
  const updated: LocalFollowUp = { ...existing, status, _sync_status: "pending" };
  await db.transaction("rw", db.follow_ups, db.sync_queue, async () => {
    await db.follow_ups.put(updated);
    await db.sync_queue.add({ type: "UPDATE", table: "follow_ups", payload: updated, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}