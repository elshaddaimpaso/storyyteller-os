import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Task, Project } from "@/lib/schemas/productivity";
import { TasksClient } from "./tasks-client";

export const instant = false;

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [{ data: tasks }, { data: projects }] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .is("deleted_at", null)
      .order("due_at", { ascending: true, nullsFirst: false }),
    supabase.from("projects").select("*").order("name"),
  ]);

  return (
    <TasksClient
      initialTasks={(tasks ?? []) as Task[]}
      projects={(projects ?? []) as Project[]}
    />
  );
}