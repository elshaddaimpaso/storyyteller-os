"use server";

import { createClient } from "@/lib/supabase/server";
import {
  projectInputSchema,
  milestoneInputSchema,
  type ProjectInput,
  type MilestoneInput,
  type Project,
  type Milestone,
  type ProjectWithStats,
  type ProjectStatus,
} from "@/lib/schemas/projects";
import type { Task } from "@/lib/schemas/productivity";

type ActionResult = { error: string | null };

// ---- List with stats ---------------------------------------

export async function listProjectsWithStats(): Promise<ProjectWithStats[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const [projectsRes, milestonesRes, tasksRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_milestones")
      .select("project_id, completed_at")
      .is("deleted_at", null),
    supabase
      .from("tasks")
      .select("project_id, status")
      .is("deleted_at", null)
      .not("project_id", "is", null),
  ]);

  const projects = (projectsRes.data ?? []) as Project[];

  const mTotal: Record<string, number> = {};
  const mDone: Record<string, number> = {};
  for (const m of milestonesRes.data ?? []) {
    mTotal[m.project_id] = (mTotal[m.project_id] ?? 0) + 1;
    if (m.completed_at) {
      mDone[m.project_id] = (mDone[m.project_id] ?? 0) + 1;
    }
  }

  const tTotal: Record<string, number> = {};
  const tDone: Record<string, number> = {};
  for (const t of tasksRes.data ?? []) {
    if (!t.project_id) continue;
    tTotal[t.project_id] = (tTotal[t.project_id] ?? 0) + 1;
    if (t.status === "done") {
      tDone[t.project_id] = (tDone[t.project_id] ?? 0) + 1;
    }
  }

  return projects.map((p) => ({
    ...p,
    milestone_total: mTotal[p.id] ?? 0,
    milestone_done: mDone[p.id] ?? 0,
    task_total: tTotal[p.id] ?? 0,
    task_done: tDone[p.id] ?? 0,
  }));
}

// ---- Detail ------------------------------------------------

export async function getProjectDetail(projectId: string): Promise<{
  project: Project | null;
  milestones: Milestone[];
  tasks: Task[];
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { project: null, milestones: [], tasks: [] };

  const [projectRes, milestonesRes, tasksRes] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("project_milestones")
      .select("*")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("order_index")
      .order("created_at"),
    supabase
      .from("tasks")
      .select("*")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("status")
      .order("due_at", { ascending: true, nullsFirst: false }),
  ]);

  return {
    project: (projectRes.data ?? null) as Project | null,
    milestones: (milestonesRes.data ?? []) as Milestone[],
    tasks: (tasksRes.data ?? []) as Task[],
  };
}

// ---- Project CRUD ------------------------------------------

export async function createProject(input: ProjectInput): Promise<ActionResult> {
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("projects").insert({
    ...parsed.data,
    name: parsed.data.name.trim(),
    description: parsed.data.description?.trim() || null,
    objective: parsed.data.objective?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateProject(
  id: string,
  input: ProjectInput
): Promise<ActionResult> {
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("projects")
    .select("completed_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  const nextCompleted =
    parsed.data.status === "completed" && !existing?.completed_at
      ? new Date().toISOString()
      : parsed.data.status !== "completed"
      ? null
      : existing?.completed_at;

  const { error } = await supabase
    .from("projects")
    .update({
      ...parsed.data,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
      objective: parsed.data.objective?.trim() || null,
      completed_at: nextCompleted,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function setProjectStatus(
  id: string,
  status: ProjectStatus
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("projects")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.rpc("soft_delete_project", {
    p_project_id: id,
  });
  return { error: error?.message ?? null };
}

// ---- Milestone CRUD ----------------------------------------

export async function createMilestone(
  projectId: string,
  input: MilestoneInput
): Promise<ActionResult> {
  const parsed = milestoneInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("project_milestones").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    description: parsed.data.description?.trim() || null,
    project_id: projectId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateMilestone(
  id: string,
  input: MilestoneInput
): Promise<ActionResult> {
  const parsed = milestoneInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("project_milestones")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function toggleMilestone(id: string, done: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("project_milestones")
    .update({ completed_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteMilestone(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("project_milestones")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}