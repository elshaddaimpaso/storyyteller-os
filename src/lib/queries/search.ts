"use server";

import { createClient } from "@/lib/supabase/server";
import { escapeSearchWildcards } from "@/lib/search-utils";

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

  const escaped = escapeSearchWildcards(query);
  const searchTerm = `%${escaped}%`;

  const [tasksRes, notesRes, projectsRes] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status")
      .is("deleted_at", null)
      .ilike("title", searchTerm)
      .limit(5),
    supabase
      .from("notes")
      .select("id, title, content, collection")
      .is("deleted_at", null)
      .or(`title.ilike.${searchTerm},content.ilike.${searchTerm}`)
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

  return results;
}