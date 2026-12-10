"use server";

import { createClient } from "@/lib/supabase/server";
import {
  courseInputSchema,
  moduleInputSchema,
  topicInputSchema,
  lectureInputSchema,
  assessmentInputSchema,
  type Course,
  type CourseInput,
  type Module,
  type ModuleInput,
  type Topic,
  type TopicInput,
  type Lecture,
  type LectureInput,
  type Assessment,
  type AssessmentInput,
  type TopicStatus,
} from "@/lib/schemas/academic";

type ActionResult = { error: string | null };

// ---- Fetch -------------------------------------------------

export async function fetchCourses(): Promise<Course[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("courses")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []) as Course[];
}

export async function fetchCourseTree(courseId: string): Promise<{
  course: Course | null;
  modules: Module[];
  topics: Topic[];
  lectures: Lecture[];
  assessments: Assessment[];
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { course: null, modules: [], topics: [], lectures: [], assessments: [] };
  }
  const [course, modules, lectures, assessments] = await Promise.all([
    supabase.from("courses").select("*").eq("id", courseId).is("deleted_at", null).maybeSingle(),
    supabase.from("modules").select("*").eq("course_id", courseId).is("deleted_at", null).order("order_index").order("created_at"),
    supabase.from("lectures").select("*").eq("course_id", courseId).is("deleted_at", null).order("delivered_at", { ascending: false, nullsFirst: false }),
    supabase.from("assessments").select("*").eq("course_id", courseId).is("deleted_at", null).order("scheduled_at", { ascending: true, nullsFirst: false }),
  ]);
  const moduleIds = (modules.data ?? []).map((m) => m.id);
  const { data: topics } = moduleIds.length
    ? await supabase.from("topics").select("*").in("module_id", moduleIds).is("deleted_at", null).order("order_index").order("created_at")
    : { data: [] as Topic[] };
  return {
    course: (course.data ?? null) as Course | null,
    modules: (modules.data ?? []) as Module[],
    topics: (topics ?? []) as Topic[],
    lectures: (lectures.data ?? []) as Lecture[],
    assessments: (assessments.data ?? []) as Assessment[],
  };
}

// ---- Courses -----------------------------------------------

export async function createCourse(input: CourseInput): Promise<ActionResult> {
  const parsed = courseInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("courses").insert({
    ...parsed.data,
    code: parsed.data.code?.trim() || null,
    description: parsed.data.description?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateCourse(id: string, input: CourseInput): Promise<ActionResult> {
  const parsed = courseInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("courses")
    .update({
      ...parsed.data,
      code: parsed.data.code?.trim() || null,
      description: parsed.data.description?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.rpc("soft_delete_course", { p_course_id: id });
  return { error: error?.message ?? null };
}

// ---- Modules -----------------------------------------------

export async function createModule(courseId: string, input: ModuleInput): Promise<ActionResult> {
  const parsed = moduleInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("modules").insert({
    ...parsed.data,
    description: parsed.data.description?.trim() || null,
    course_id: courseId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateModule(id: string, input: ModuleInput): Promise<ActionResult> {
  const parsed = moduleInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("modules")
    .update({ ...parsed.data, description: parsed.data.description?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteModule(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const now = new Date().toISOString();
  const { error: topicErr } = await supabase
    .from("topics")
    .update({ deleted_at: now })
    .eq("module_id", id)
    .is("deleted_at", null);
  if (topicErr) return { error: topicErr.message };
  const { error } = await supabase
    .from("modules")
    .update({ deleted_at: now })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Topics ------------------------------------------------

export async function createTopic(moduleId: string, input: TopicInput): Promise<ActionResult> {
  const parsed = topicInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("topics").insert({
    ...parsed.data,
    description: parsed.data.description?.trim() || null,
    module_id: moduleId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateTopic(id: string, input: TopicInput): Promise<ActionResult> {
  const parsed = topicInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("topics")
    .update({ ...parsed.data, description: parsed.data.description?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function setTopicStatus(id: string, status: TopicStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("topics")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteTopic(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("topics")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Lectures ----------------------------------------------

export async function createLecture(courseId: string, input: LectureInput): Promise<ActionResult> {
  const parsed = lectureInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("lectures").insert({
    ...parsed.data,
    notes: parsed.data.notes?.trim() || null,
    course_id: courseId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateLecture(id: string, input: LectureInput): Promise<ActionResult> {
  const parsed = lectureInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("lectures")
    .update({ ...parsed.data, notes: parsed.data.notes?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteLecture(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("lectures")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Assessments -------------------------------------------

export async function createAssessment(courseId: string, input: AssessmentInput): Promise<ActionResult> {
  const parsed = assessmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("assessments").insert({
    ...parsed.data,
    notes: parsed.data.notes?.trim() || null,
    course_id: courseId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateAssessment(id: string, input: AssessmentInput): Promise<ActionResult> {
  const parsed = assessmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("assessments")
    .update({ ...parsed.data, notes: parsed.data.notes?.trim() || null })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteAssessment(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("assessments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}