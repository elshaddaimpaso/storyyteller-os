"use server";

import { createClient } from "@/lib/supabase/server";
import { escapePostgrestLikePattern } from "@/lib/search-utils";

export type SearchResult = {
  id: string;
  type:
    | "task"
    | "note"
    | "project"
    | "course"
    | "module"
    | "topic"
    | "lecture"
    | "assessment"
    | "study-session";
  title: string;
  subtitle?: string;
  href: string;
};

export async function globalSearch(query: string): Promise<SearchResult[]> {
  if (!query || query.trim().length < 2) return [];

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const searchTerm = escapePostgrestLikePattern(query);

  const [
    tasksRes,
    notesRes,
    projectsRes,
    coursesRes,
    modulesRes,
    topicsRes,
    lecturesRes,
    assessmentsRes,
    sessionsRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status, description")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("notes")
      .select("id, title, content, collection")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},content.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("projects")
      .select("id, name, status, description, objective")
      .is("deleted_at", null)
      .or(`name.ilike.${searchTerm},description.ilike.${searchTerm},objective.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("courses")
      .select("id, title, code, description")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},code.ilike.${searchTerm},description.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("modules")
      .select("id, title, course_id, description")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("topics")
      .select("id, title, status, module_id, description")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("lectures")
      .select("id, title, notes, course_id")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},notes.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("assessments")
      .select("id, title, kind, notes, course_id")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},notes.ilike.${searchTerm}`)
      .limit(5),
    supabase
      .from("study_sessions")
      .select("id, subject, topic, notes, session_type, course_id")
      .or(`subject.ilike.${searchTerm},topic.ilike.${searchTerm},notes.ilike.${searchTerm}`)
      .limit(5),
  ]);

  const searchResponses = [
    tasksRes,
    notesRes,
    projectsRes,
    coursesRes,
    modulesRes,
    topicsRes,
    lecturesRes,
    assessmentsRes,
    sessionsRes,
  ];
  const failedResponse = searchResponses.find((response) => response.error);
  if (failedResponse?.error) {
    throw new Error(`Global search failed: ${failedResponse.error.message}`);
  }

  const topicModuleIds = Array.from(
    new Set((topicsRes.data ?? []).map((topic) => topic.module_id))
  );
  const moduleCourseById = new Map(
    (modulesRes.data ?? []).map((courseModule) => [courseModule.id, courseModule.course_id])
  );
  if (topicModuleIds.length > 0) {
    const { data, error } = await supabase
      .from("modules")
      .select("id, course_id")
      .in("id", topicModuleIds)
      .is("deleted_at", null);
    if (error) throw new Error(`Global search failed: ${error.message}`);
    for (const courseModule of data ?? []) {
      moduleCourseById.set(courseModule.id, courseModule.course_id);
    }
  }

  const results: SearchResult[] = [];

  for (const t of tasksRes.data ?? []) {
    results.push({
      id: t.id,
      type: "task",
      title: t.title,
      subtitle: `Task · ${t.status}`,
      href: `/tasks?id=${encodeURIComponent(t.id)}`,
    });
  }

  for (const n of notesRes.data ?? []) {
    results.push({
      id: n.id,
      type: "note",
      title: n.title,
      subtitle: `Note · ${n.collection}`,
      href: `/knowledge/view?id=${encodeURIComponent(n.id)}`,
    });
  }

  for (const p of projectsRes.data ?? []) {
    results.push({
      id: p.id,
      type: "project",
      title: p.name,
      subtitle: `Project · ${p.status}`,
      href: `/projects/view?id=${encodeURIComponent(p.id)}`,
    });
  }

  for (const course of coursesRes.data ?? []) {
    results.push({
      id: course.id,
      type: "course",
      title: course.title,
      subtitle: course.code ? `Course · ${course.code}` : "Course",
      href: `/academic/view?id=${encodeURIComponent(course.id)}`,
    });
  }

  for (const courseModule of modulesRes.data ?? []) {
    results.push({
      id: courseModule.id,
      type: "module",
      title: courseModule.title,
      subtitle: "Module",
      href: `/academic/view?id=${encodeURIComponent(courseModule.course_id)}`,
    });
  }

  for (const topic of topicsRes.data ?? []) {
    const courseId = moduleCourseById.get(topic.module_id);
    results.push({
      id: topic.id,
      type: "topic",
      title: topic.title,
      subtitle: `Topic · ${topic.status.replaceAll("_", " ")}`,
      href: courseId
        ? `/academic/view?id=${encodeURIComponent(courseId)}`
        : "/academic",
    });
  }

  for (const lecture of lecturesRes.data ?? []) {
    results.push({
      id: lecture.id,
      type: "lecture",
      title: lecture.title,
      subtitle: "Lecture",
      href: `/academic/view?id=${encodeURIComponent(lecture.course_id)}`,
    });
  }

  for (const assessment of assessmentsRes.data ?? []) {
    results.push({
      id: assessment.id,
      type: "assessment",
      title: assessment.title,
      subtitle: `Assessment · ${assessment.kind}`,
      href: `/academic?tab=assessments&assessment=${encodeURIComponent(assessment.id)}`,
    });
  }

  for (const session of sessionsRes.data ?? []) {
    results.push({
      id: session.id,
      type: "study-session",
      title: session.subject,
      subtitle: session.topic
        ? `Study session · ${session.topic}`
        : `Study session · ${session.session_type}`,
      href: `/study?session=${encodeURIComponent(session.id)}`,
    });
  }

  return results;
}