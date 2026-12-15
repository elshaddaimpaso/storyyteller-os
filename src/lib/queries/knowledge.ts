"use server";

import { createClient } from "@/lib/supabase/server";
import {
  noteInputSchema,
  sourceInputSchema,
  type Note,
  type NoteInput,
  type NoteCollection,
  type Tag,
  type Source,
  type SourceInput,
} from "@/lib/schemas/knowledge";

type ActionResult = { error: string | null };
type CreateNoteResult = { id: string | null; error: string | null };

const NOTE_FIELDS =
  "id, user_id, title, content, collection, is_pinned, topic_id, lecture_id, deleted_at, created_at, updated_at";

// ---- Fetch -------------------------------------------------

export async function listNotes(opts: {
  query?: string;
  collection?: NoteCollection | null;
}): Promise<Note[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  let q = supabase
    .from("notes")
    .select(NOTE_FIELDS)
    .is("deleted_at", null)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  const trimmed = opts.query?.trim();
  if (trimmed) {
    q = q.textSearch("content_tsv", trimmed, {
      type: "websearch",
      config: "english",
    });
  }
  if (opts.collection) q = q.eq("collection", opts.collection);

  const { data } = await q;
  return (data ?? []) as Note[];
}

export async function getNote(id: string): Promise<{
  note: Note | null;
  tags: Tag[];
  sources: Source[];
  allTags: Tag[];
  academicLinks: {
    topic: { id: string; title: string; courseId: string | null } | null;
    lecture: { id: string; title: string; courseId: string } | null;
  };
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      note: null,
      tags: [],
      sources: [],
      allTags: [],
      academicLinks: { topic: null, lecture: null },
    };
  }

  const [noteRes, allTagsRes] = await Promise.all([
    supabase.from("notes").select(NOTE_FIELDS).eq("id", id).is("deleted_at", null).maybeSingle(),
    supabase.from("tags").select("*").is("deleted_at", null).order("name"),
  ]);

  if (!noteRes.data) {
    return {
      note: null,
      tags: [],
      sources: [],
      allTags: [],
      academicLinks: { topic: null, lecture: null },
    };
  }

  const [tagLinksRes, sourcesRes, topicRes, lectureRes] = await Promise.all([
    supabase.from("note_tags").select("tag_id").eq("note_id", id),
    supabase.from("sources").select("*").eq("note_id", id).order("created_at"),
    noteRes.data.topic_id
      ? supabase
          .from("topics")
          .select("id, title, module_id")
          .eq("id", noteRes.data.topic_id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    noteRes.data.lecture_id
      ? supabase
          .from("lectures")
          .select("id, title, course_id")
          .eq("id", noteRes.data.lecture_id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const topicModuleRes = topicRes.data
    ? await supabase
        .from("modules")
        .select("course_id")
        .eq("id", topicRes.data.module_id)
        .eq("user_id", user.id)
        .maybeSingle()
    : null;
  const tagIds = (tagLinksRes.data ?? []).map((r) => r.tag_id);
  const tagsRes = tagIds.length
    ? await supabase.from("tags").select("*").in("id", tagIds).order("name")
    : { data: [] as Tag[] };

  return {
    note: noteRes.data as Note,
    tags: (tagsRes.data ?? []) as Tag[],
    sources: (sourcesRes.data ?? []) as Source[],
    allTags: (allTagsRes.data ?? []) as Tag[],
    academicLinks: {
      topic: topicRes.data
        ? {
            id: topicRes.data.id,
            title: topicRes.data.title,
            courseId: topicModuleRes?.data?.course_id ?? null,
          }
        : null,
      lecture: lectureRes.data
        ? {
            id: lectureRes.data.id,
            title: lectureRes.data.title,
            courseId: lectureRes.data.course_id,
          }
        : null,
    },
  };
}

// ---- Notes CRUD --------------------------------------------

export async function createNote(input: NoteInput): Promise<CreateNoteResult> {
  const parsed = noteInputSchema.safeParse(input);
  if (!parsed.success) return { id: null, error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { id: null, error: "Not authenticated" };
  const { data, error } = await supabase
    .from("notes")
    .insert({
      ...parsed.data,
      title: parsed.data.title.trim(),
      content: parsed.data.content,
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) return { id: null, error: error.message };
  return { id: data.id, error: null };
}

export async function updateNote(id: string, input: NoteInput): Promise<ActionResult> {
  const parsed = noteInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("notes")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      content: parsed.data.content,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteNote(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("notes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Tags --------------------------------------------------

async function upsertTag(
  name: string
): Promise<{ id: string | null; error: string | null }> {
  const trimmed = name.trim();
  if (!trimmed) return { id: null, error: "Tag name required" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { id: null, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("tags")
    .select("id")
    .eq("user_id", user.id)
    .ilike("name", trimmed)
    .is("deleted_at", null)
    .maybeSingle();
  if (existing) return { id: existing.id, error: null };

  const { data: created, error } = await supabase
    .from("tags")
    .insert({ user_id: user.id, name: trimmed })
    .select("id")
    .single();
  if (error) return { id: null, error: error.message };
  return { id: created.id, error: null };
}

export async function addTagToNote(noteId: string, tagName: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { id: tagId, error: tagErr } = await upsertTag(tagName);
  if (tagErr || !tagId) return { error: tagErr ?? "Failed to create tag" };

  const { error } = await supabase
    .from("note_tags")
    .insert({ note_id: noteId, tag_id: tagId, user_id: user.id });
  return { error: error?.message ?? null };
}

export async function removeTagFromNote(noteId: string, tagId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("note_tags")
    .delete()
    .eq("note_id", noteId)
    .eq("tag_id", tagId);
  return { error: error?.message ?? null };
}

// ---- Sources -----------------------------------------------

export async function addSource(noteId: string, input: SourceInput): Promise<ActionResult> {
  const parsed = sourceInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("sources").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    url: parsed.data.url?.trim() || null,
    author: parsed.data.author?.trim() || null,
    note_id: noteId,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function deleteSource(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("sources")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}