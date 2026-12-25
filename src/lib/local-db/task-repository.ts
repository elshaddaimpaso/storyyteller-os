import { db, type LocalTask } from "./db";
import { syncNow } from "./sync";
import type { TaskInput } from "@/lib/schemas/productivity";

// Fallback UUID generator for non-secure contexts (e.g., http://192.168.x.x)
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

export function nextDueAt(current: string | null, rule: LocalTask["recurrence_rule"]): string | null {
  if (!current || rule === "none") return null;
  const date = new Date(current);
  if (Number.isNaN(date.getTime())) return null;

  if (rule === "daily") date.setDate(date.getDate() + 1);
  if (rule === "weekly") date.setDate(date.getDate() + 7);
  if (rule === "monthly") date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

export async function getTasks(userId: string) {
  return db.tasks
    .where("user_id")
    .equals(userId)
    .filter((t) => t._sync_status !== "deleted")
    .toArray();
}

export async function createTask(userId: string, input: TaskInput) {
  const now = new Date().toISOString();
  const id = generateUUID();
  
  const task: LocalTask = {
    id,
    user_id: userId,
    title: input.title,
    description: input.description || null,
    status: input.status,
    priority: input.priority,
    due_at: input.due_at || null,
    scheduled_start: input.scheduled_start || null,
    scheduled_end: input.scheduled_end || null,
    estimated_minutes: input.estimated_minutes || null,
    recurrence_rule: input.recurrence_rule || "none",
    recurrence_end_at: input.recurrence_end_at || null,
    completed_at: null,
    project_id: input.project_id || null,
    parent_task_id: input.parent_task_id || null,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    _sync_status: "pending",
  };

  await db.transaction("rw", db.tasks, db.sync_queue, async () => {
    await db.tasks.add(task);
    await db.sync_queue.add({
      type: "CREATE",
      table: "tasks",
      payload: task,
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
  return task;
}

export async function updateTask(userId: string, id: string, input: TaskInput) {
  const now = new Date().toISOString();
  
  await db.transaction("rw", db.tasks, db.sync_queue, async () => {
    const existing = await db.tasks.get(id);
    if (!existing) return;

    const updatedTask: LocalTask = {
      ...existing,
      ...input,
      updated_at: now,
      _sync_status: "pending",
    };
    
    if (input.status === "done" && existing.status !== "done") {
      updatedTask.completed_at = now;
    } else if (input.status !== "done") {
      updatedTask.completed_at = null;
    }

    await db.tasks.put(updatedTask);
    await db.sync_queue.add({
      type: "UPDATE",
      table: "tasks",
      payload: updatedTask,
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}

export async function toggleTaskComplete(userId: string, id: string, completed: boolean) {
  const existing = await db.tasks.get(id);
  if (!existing) return;
  
  await updateTask(userId, id, {
    title: existing.title,
    description: existing.description,
    status: completed ? "done" : "todo",
    priority: existing.priority,
    due_at: existing.due_at,
    scheduled_start: existing.scheduled_start,
    scheduled_end: existing.scheduled_end,
    estimated_minutes: existing.estimated_minutes,
    project_id: existing.project_id,
    parent_task_id: existing.parent_task_id,
    recurrence_rule: existing.recurrence_rule,
    recurrence_end_at: existing.recurrence_end_at,
  });

  if (completed && existing.recurrence_rule && existing.recurrence_rule !== "none") {
    const nextDue = nextDueAt(existing.due_at, existing.recurrence_rule);
    if (
      nextDue &&
      (!existing.recurrence_end_at ||
        new Date(nextDue).getTime() <= new Date(existing.recurrence_end_at).getTime())
    ) {
      await createTask(userId, {
        title: existing.title,
        description: existing.description,
        status: "todo",
        priority: existing.priority,
        due_at: nextDue,
        scheduled_start: null,
        scheduled_end: null,
        estimated_minutes: existing.estimated_minutes,
        project_id: existing.project_id,
        parent_task_id: existing.parent_task_id,
        recurrence_rule: existing.recurrence_rule,
        recurrence_end_at: existing.recurrence_end_at,
      });
    }
  }
}

export async function deleteTask(userId: string, id: string) {
  const now = new Date().toISOString();
  
  await db.transaction("rw", db.tasks, db.sync_queue, async () => {
    const existing = await db.tasks.get(id);
    if (!existing) return;

    await db.tasks.update(id, { 
      _sync_status: "deleted",
      deleted_at: now 
    });

    await db.sync_queue.add({
      type: "DELETE",
      table: "tasks",
      payload: { id },
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}

export async function restoreTask(userId: string, id: string) {
  const existing = await db.tasks.get(id);
  if (!existing) return;
  const now = new Date().toISOString();
  const restored: LocalTask = {
    ...existing,
    deleted_at: null,
    updated_at: now,
    _sync_status: "pending",
  };
  await db.transaction("rw", db.tasks, db.sync_queue, async () => {
    await db.tasks.put(restored);
    await db.sync_queue.add({
      type: "UPDATE",
      table: "tasks",
      payload: restored,
      timestamp: Date.now(),
    });
  });
  syncNow(userId).catch(console.error);
}