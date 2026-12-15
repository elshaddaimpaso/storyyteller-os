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
import type { Course, Topic } from "@/lib/schemas/academic";

export type StudyCourseOption = Pick<Course, "id" | "title" | "code">;
export type StudyTopicOption = Pick<Topic, "id" | "title" | "module_id"> & {
  course_id: string;
};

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

export async function getStudySessionById(id: string): Promise<StudySession | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw new Error(`Could not load study session: ${error.message}`);
  }
  return data as StudySession | null;
}

export async function listStudyAcademicOptions(): Promise<{
  courses: StudyCourseOption[];
  topics: StudyTopicOption[];
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { courses: [], topics: [] };

  const [coursesRes, modulesRes, topicsRes] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, code")
      .eq("user_id", user.id)
      .is("deleted_at", null),
    supabase
      .from("modules")
      .select("id, course_id")
      .eq("user_id", user.id)
      .is("deleted_at", null),
    supabase
      .from("topics")
      .select("id, title, module_id")
      .eq("user_id", user.id)
      .is("deleted_at", null),
  ]);
  const failedResponse = [coursesRes, modulesRes, topicsRes].find(
    (response) => response.error
  );
  if (failedResponse?.error) {
    throw new Error(`Could not load study course and topic options: ${failedResponse.error.message}`);
  }

  const courseByModuleId = new Map(
    (modulesRes.data ?? []).map((module) => [module.id, module.course_id])
  );
  const topics = (topicsRes.data ?? []).flatMap((topic) => {
    const courseId = courseByModuleId.get(topic.module_id);
    return courseId ? [{ ...topic, course_id: courseId }] : [];
  });

  return {
    courses: (coursesRes.data ?? []) as StudyCourseOption[],
    topics: topics as StudyTopicOption[],
  };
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