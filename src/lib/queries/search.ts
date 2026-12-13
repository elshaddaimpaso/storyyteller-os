"use server";

import { createClient } from "@/lib/supabase/server";

export type SearchResult = {
  id: string;
  type: "task" | "note" | "project";
  title: string;
  subtitle?: string;
  href: string;
};

export async function globalSearch(query: string): Promise<SearchResult[]> {
  if (!query || query.trim().length < 2) return [];
  
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const searchTerm = `%${query.trim()}%`;

  const [tasksRes, notesRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status")
      .is("deleted_at", null)
      .ilike("title", searchTerm)
      .limit(5),
    supabase
      .from("notes")
      .select("id, title, collection")
      .is("deleted_at", null)
      .ilike("title", searchTerm)
      .limit(5),
    supabase
      .from("projects")
      .select("id, name, status")
      .is("deleted_at", null)
      .ilike("name", searchTerm)
      .limit(5),
  ]);

  const results: SearchResult[] = [];

  for (const t of tasksRes.data ?? []) {
    results.push({
      id: t.id,
      type: "task",
      title: t.title,
      subtitle: `Task · ${t.status}`,
      href: "/tasks", // We could deep link to a specific task in the future
    });
  }

  for (const n of notesRes.data ?? []) {
    results.push({
      id: n.id,
      type: "note",
      title: n.title,
      subtitle: `Note · ${n.collection}`,
      href: `/knowledge/${n.id}`,
    });
  }

  for (const p of projectsRes.data ?? []) {
    results.push({
      id: p.id,
      type: "project",
      title: p.name,
      subtitle: `Project · ${p.status}`,
      href: `/projects/${p.id}`,
    });
  }

  return results;
}