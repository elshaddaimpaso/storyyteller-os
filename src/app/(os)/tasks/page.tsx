import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TasksClient } from "./tasks-client";
import type { Project } from "@/lib/schemas/productivity";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; id?: string }>;
}) {
  const { new: isNew, id } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: projects } = await supabase.from("projects").select("*").order("name");

  return (
    <TasksClient
      userId={user.id}
      projects={(projects ?? []) as Project[]}
      isNew={isNew === "true"}
      selectedTaskId={id}
    />
  );
}