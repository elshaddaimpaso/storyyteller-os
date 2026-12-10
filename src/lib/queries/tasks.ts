"use server";

import { createClient } from "@/lib/supabase/server";
import { taskInputSchema, type Task, type TaskInput } from "@/lib/schemas/productivity";

type ActionResult = { error: string | null };

export async function fetchTasks(): Promise<Task[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("tasks")
    .select("*")
    .is("deleted_at", null)
    .order("due_at", { ascending: true, nullsFirst: false });
  return (data ?? []) as Task[];
}

export async function createTask(input: TaskInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await supabase.from("tasks").insert({
    ...parsed.data,
    description: parsed.data.description?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateTask(id: string, input: TaskInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: existing } = await supabase
    .from("tasks")
    .select("completed_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  const nextCompleted =
    parsed.data.status === "done" && !existing?.completed_at
      ? new Date().toISOString()
      : parsed.data.status !== "done"
        ? null
        : existing?.completed_at;

  const { error } = await supabase
    .from("tasks")
    .update({
      ...parsed.data,
      description: parsed.data.description?.trim() || null,
      completed_at: nextCompleted,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function toggleTaskComplete(id: string, completed: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("tasks")
    .update({
      status: completed ? "done" : "todo",
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("tasks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}