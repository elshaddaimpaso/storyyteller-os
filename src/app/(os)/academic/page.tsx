import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AcademicClient } from "./academic-client";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; assessment?: string }>;
}) {
  const { tab, assessment } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  return (
    <AcademicClient
      key={tab === "assessments" ? "assessments" : "courses"}
      userId={user.id}
      initialTab={tab === "assessments" ? "assessments" : "courses"}
      selectedAssessmentId={assessment}
    />
  );
}