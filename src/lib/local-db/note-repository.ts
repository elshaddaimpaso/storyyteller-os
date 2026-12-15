import { db, type LocalNote } from "./db";
import { syncNow } from "./sync";
import type { NoteInput } from "@/lib/schemas/knowledge";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getNotes(userId: string) {
  return db.notes
    .where("user_id")
    .equals(userId)
    .filter((n) => n._sync_status !== "deleted")
    .reverse()
    .sortBy("updated_at");
}

export async function createNote(userId: string, input: NoteInput) {
  const now = new Date().toISOString();
  const id = generateUUID();
  
  const note: LocalNote = {
    id,
    user_id: userId,
    title: input.title,
    content: input.content,
    collection: input.collection,
    is_pinned: input.is_pinned,
    topic_id: input.topic_id,
    lecture_id: input.lecture_id,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    _sync_status: "pending",
  };

  await db.transaction("rw", db.notes, db.sync_queue, async () => {
    await db.notes.add(note);
    await db.sync_queue.add({
      type: "CREATE",
      table: "notes",
      payload: note,
      timestamp: Date.now(),
      status: "pending",
      attempts: 0,
      uploaded_version: now,
    });
  });

  syncNow(userId).catch(console.error);
  return note;
}

export async function updateNote(userId: string, id: string, input: NoteInput) {
  const now = new Date().toISOString();
  
  await db.transaction("rw", db.notes, db.sync_queue, async () => {
    const existing = await db.notes.get(id);
    if (!existing) return;

    const updatedNote: LocalNote = {
      ...existing,
      ...input,
      updated_at: now,
      _sync_status: "pending",
    };

    await db.notes.put(updatedNote);
    await db.sync_queue.add({
      type: "UPDATE",
      table: "notes",
      payload: updatedNote,
      timestamp: Date.now(),
      status: "pending",
      attempts: 0,
      uploaded_version: now,
    });
  });

  syncNow(userId).catch(console.error);
}

export async function deleteNote(userId: string, id: string) {
  const now = new Date().toISOString();
  
  await db.transaction("rw", db.notes, db.sync_queue, async () => {
    const existing = await db.notes.get(id);
    if (!existing) return;

    await db.notes.update(id, { 
      _sync_status: "deleted",
      deleted_at: now 
    });

    await db.sync_queue.add({
      type: "DELETE",
      table: "notes",
      payload: { id },
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}