import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listProjectsWithStats } from "@/lib/queries/projects";
import { ProjectsClient } from "./projects-client";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const projects = await listProjectsWithStats();

  return <ProjectsClient initialProjects={projects} />;
}