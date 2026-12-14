import { db, type LocalCourse, type LocalTopic } from "./db";
import { syncNow } from "./sync";
import type { CourseInput, TopicStatus } from "@/lib/schemas/academic";

function genUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function createCourse(userId: string, input: CourseInput) {
  const course: LocalCourse = {
    id: genUUID(), user_id: userId, ...input,
    code: input.code || null, description: input.description || null,
    deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };
  await db.transaction("rw", db.courses, db.sync_queue, async () => {
    await db.courses.add(course);
    await db.sync_queue.add({ type: "CREATE", table: "courses", payload: course, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteCourse(userId: string, id: string) {
  const now = new Date().toISOString();

  await db.transaction("rw", db.courses, db.sync_queue, async () => {
    const existing = await db.courses.get(id);
    if (!existing) return;

    await db.courses.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({
      type: "DELETE",
      table: "courses",
      payload: { id },
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}

export async function updateTopicStatus(userId: string, id: string, status: TopicStatus) {
  const existing = await db.topics.get(id);
  if (!existing) return;
  const updated: LocalTopic = { ...existing, status, _sync_status: "pending" };
  await db.transaction("rw", db.topics, db.sync_queue, async () => {
    await db.topics.put(updated);
    await db.sync_queue.add({ type: "UPDATE", table: "topics", payload: updated, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}