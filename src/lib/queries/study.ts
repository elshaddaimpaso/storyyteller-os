"use server";

import { createClient } from "@/lib/supabase/server";
import {
  studySessionInputSchema,
  studyGoalInputSchema,
  type StudySession,
  type StudySessionInput,
  type StudyGoal,
  type StudyGoalInput,
} from "@/lib/schemas/study";

type ActionResult = { error: string | null };

export async function listRecentSessions(limit = 50): Promise<StudySession[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("study_sessions")
    .select("*")
    .order("start_time", { ascending: false })
    .limit(limit);
  return (data ?? []) as StudySession[];
}

export async function createStudySession(input: StudySessionInput): Promise<ActionResult> {
  const parsed = studySessionInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  
  const { error } = await supabase.from("study_sessions").insert({
    ...parsed.data,
    subject: parsed.data.subject.trim(),
    topic: parsed.data.topic?.trim() || null,
    notes: parsed.data.notes?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function listStudyGoals(): Promise<StudyGoal[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("study_goals")
    .select("*")
    .is("deleted_at", null)
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  return (data ?? []) as StudyGoal[];
}

export async function createStudyGoal(input: StudyGoalInput): Promise<ActionResult> {
  const parsed = studyGoalInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  
  const { error } = await supabase.from("study_goals").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function deleteStudyGoal(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("study_goals")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}