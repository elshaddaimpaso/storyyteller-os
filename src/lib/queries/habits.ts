"use server";

import { createClient } from "@/lib/supabase/server";
import {
  habitInputSchema,
  habitLogInputSchema,
  commitmentInputSchema,
  type Habit,
  type HabitInput,
  type HabitLog,
  type HabitLogInput,
  type Commitment,
  type CommitmentInput,
  type CommitmentStatus,
} from "@/lib/schemas/accountability";

type ActionResult = { error: string | null };

// ---- Habits ------------------------------------------------

export async function listHabits(): Promise<Habit[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("habits")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  return (data ?? []) as Habit[];
}

export async function listHabitLogsForRange(
  startDate: string,
  endDate: string
): Promise<HabitLog[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("habit_logs")
    .select("*")
    .gte("log_date", startDate)
    .lte("log_date", endDate)
    .order("log_date", { ascending: false });
  return (data ?? []) as HabitLog[];
}

export async function createHabit(input: HabitInput): Promise<ActionResult> {
  const parsed = habitInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("habits").insert({
    ...parsed.data,
    name: parsed.data.name.trim(),
    description: parsed.data.description?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateHabit(id: string, input: HabitInput): Promise<ActionResult> {
  const parsed = habitInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("habits")
    .update({
      ...parsed.data,
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteHabit(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("habits")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Habit logs --------------------------------------------

export async function upsertHabitLog(input: HabitLogInput): Promise<ActionResult> {
  const parsed = habitLogInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // count = 0 means "no log for this date" → delete if exists
  if (parsed.data.count === 0) {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", parsed.data.habit_id)
      .eq("log_date", parsed.data.log_date)
      .eq("user_id", user.id);
    return { error: error?.message ?? null };
  }

  const { error } = await supabase.from("habit_logs").upsert(
    {
      habit_id: parsed.data.habit_id,
      log_date: parsed.data.log_date,
      count: parsed.data.count,
      notes: parsed.data.notes?.trim() || null,
      user_id: user.id,
    },
    { onConflict: "habit_id,log_date" }
  );
  return { error: error?.message ?? null };
}

// ---- Commitments -------------------------------------------

export async function listCommitments(): Promise<Commitment[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("commitments")
    .select("*")
    .is("deleted_at", null)
    .order("status", { ascending: true })
    .order("deadline", { ascending: true, nullsFirst: false });
  return (data ?? []) as Commitment[];
}

export async function createCommitment(input: CommitmentInput): Promise<ActionResult> {
  const parsed = commitmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("commitments").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    description: parsed.data.description?.trim() || null,
    owner: parsed.data.owner?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateCommitment(id: string, input: CommitmentInput): Promise<ActionResult> {
  const parsed = commitmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("commitments")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
      owner: parsed.data.owner?.trim() || null,
      completed_at:
        parsed.data.status === "done"
          ? new Date().toISOString()
          : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function setCommitmentStatus(id: string, status: CommitmentStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("commitments")
    .update({
      status,
      completed_at: status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteCommitment(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("commitments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}