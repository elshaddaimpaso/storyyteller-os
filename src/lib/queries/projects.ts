"use server";

import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/schemas/productivity";

export async function fetchProjects(): Promise<Project[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("projects")
    .select("*")
    .order("name", { ascending: true });
  return (data ?? []) as Project[];
}