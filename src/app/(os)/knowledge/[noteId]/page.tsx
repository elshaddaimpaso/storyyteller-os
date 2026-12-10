import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Note, Tag, Source } from "@/lib/schemas/knowledge";
import { NoteDetailClient } from "./note-detail-client";

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ noteId: string }>;
}) {
  const { noteId } = await params;
  await io();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: note } = await supabase
    .from("notes")
    .select(
      "id, user_id, title, content, collection, is_pinned, deleted_at, created_at, updated_at"
    )
    .eq("id", noteId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!note) notFound();

  const [tagLinksRes, sourcesRes, allTagsRes] = await Promise.all([
    supabase.from("note_tags").select("tag_id").eq("note_id", noteId),
    supabase
      .from("sources")
      .select("*")
      .eq("note_id", noteId)
      .order("created_at"),
    supabase.from("tags").select("*").is("deleted_at", null).order("name"),
  ]);

  const tagIds = (tagLinksRes.data ?? []).map((r) => r.tag_id);
  const tagsRes = tagIds.length
    ? await supabase.from("tags").select("*").in("id", tagIds).order("name")
    : { data: [] as Tag[] };

  return (
    <NoteDetailClient
      note={note as Note}
      tags={(tagsRes.data ?? []) as Tag[]}
      sources={(sourcesRes.data ?? []) as Source[]}
      allTags={(allTagsRes.data ?? []) as Tag[]}
    />
  );
}