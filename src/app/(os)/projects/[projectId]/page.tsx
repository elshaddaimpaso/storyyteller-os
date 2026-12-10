import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProjectDetail } from "@/lib/queries/projects";
import { ProjectDetailClient } from "./project-detail-client";

export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const detail = await getProjectDetail(projectId);
  if (!detail.project) notFound();

  return (
    <ProjectDetailClient
      project={detail.project}
      milestones={detail.milestones}
      tasks={detail.tasks}
    />
  );
}