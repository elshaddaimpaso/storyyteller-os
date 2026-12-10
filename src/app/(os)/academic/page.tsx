import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Course } from "@/lib/schemas/academic";
import { AcademicClient } from "./academic-client";

export const instant = false;

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data } = await supabase
    .from("courses")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return <AcademicClient initialCourses={(data ?? []) as Course[]} />;
}