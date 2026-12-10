import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  Course,
  Module,
  Topic,
  Lecture,
  Assessment,
} from "@/lib/schemas/academic";
import { CourseDetailClient } from "./course-detail-client";

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!course) notFound();

  const [modulesRes, lecturesRes, assessmentsRes] = await Promise.all([
    supabase
      .from("modules")
      .select("*")
      .eq("course_id", courseId)
      .is("deleted_at", null)
      .order("order_index")
      .order("created_at"),
    supabase
      .from("lectures")
      .select("*")
      .eq("course_id", courseId)
      .is("deleted_at", null)
      .order("delivered_at", { ascending: false, nullsFirst: false }),
    supabase
      .from("assessments")
      .select("*")
      .eq("course_id", courseId)
      .is("deleted_at", null)
      .order("scheduled_at", { ascending: true, nullsFirst: false }),
  ]);

  const moduleIds = (modulesRes.data ?? []).map((m) => m.id);
  const topicsRes = moduleIds.length
    ? await supabase
        .from("topics")
        .select("*")
        .in("module_id", moduleIds)
        .is("deleted_at", null)
        .order("order_index")
        .order("created_at")
    : { data: [] as Topic[] };

  return (
    <CourseDetailClient
      course={course as Course}
      modules={(modulesRes.data ?? []) as Module[]}
      topics={(topicsRes.data ?? []) as Topic[]}
      lectures={(lecturesRes.data ?? []) as Lecture[]}
      assessments={(assessmentsRes.data ?? []) as Assessment[]}
    />
  );
}