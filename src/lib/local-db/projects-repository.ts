import { db, type LocalProject, type LocalMilestone } from "./db";
import { syncNow } from "./sync";
import type { ProjectInput, MilestoneInput } from "@/lib/schemas/projects";

function genUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function createProject(userId: string, input: ProjectInput) {
  const project: LocalProject = {
    id: genUUID(), user_id: userId, ...input,
    description: input.description || null, objective: input.objective || null,
    start_date: input.start_date || null, target_date: input.target_date || null, completed_at: null,
    deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };
  await db.transaction("rw", db.projects, db.sync_queue, async () => {
    await db.projects.add(project);
    await db.sync_queue.add({ type: "CREATE", table: "projects", payload: project, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function deleteProject(userId: string, id: string) {
  const now = new Date().toISOString();

  await db.transaction("rw", db.projects, db.sync_queue, async () => {
    const existing = await db.projects.get(id);
    if (!existing) return;

    await db.projects.update(id, { _sync_status: "deleted", deleted_at: now });
    await db.sync_queue.add({
      type: "DELETE",
      table: "projects",
      payload: { id },
      timestamp: Date.now(),
    });
  });

  syncNow(userId).catch(console.error);
}

export async function createMilestone(userId: string, projectId: string, input: MilestoneInput) {
  const milestone: LocalMilestone = {
    id: genUUID(), user_id: userId, project_id: projectId, ...input,
    description: input.description || null, due_on: input.due_on || null,
    completed_at: null, deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    _sync_status: "pending",
  };
  await db.transaction("rw", db.project_milestones, db.sync_queue, async () => {
    await db.project_milestones.add(milestone);
    await db.sync_queue.add({ type: "CREATE", table: "project_milestones", payload: milestone, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}

export async function toggleMilestone(userId: string, id: string, done: boolean) {
  const existing = await db.project_milestones.get(id);
  if (!existing) return;
  const updated: LocalMilestone = { ...existing, completed_at: done ? new Date().toISOString() : null, _sync_status: "pending" };
  await db.transaction("rw", db.project_milestones, db.sync_queue, async () => {
    await db.project_milestones.put(updated);
    await db.sync_queue.add({ type: "UPDATE", table: "project_milestones", payload: updated, timestamp: Date.now() });
  });
  syncNow(userId).catch(console.error);
}