import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Note } from "@/lib/schemas/knowledge";
import { KnowledgeClient } from "./knowledge-client";

export const instant = false;

export default async function Page() {
  await io();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data } = await supabase
    .from("notes")
    .select(
      "id, user_id, title, content, collection, is_pinned, deleted_at, created_at, updated_at"
    )
    .is("deleted_at", null)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  return <KnowledgeClient initialNotes={(data ?? []) as Note[]} />;
}