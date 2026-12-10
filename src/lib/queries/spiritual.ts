"use server";

import { createClient } from "@/lib/supabase/server";
import {
  bookmarkInputSchema,
  prayerInputSchema,
  reflectionInputSchema,
  type BookmarkInput,
  type PrayerInput,
  type ReflectionInput,
  type ScriptureBookmark,
  type Prayer,
  type SpiritualReflection,
  type MemorizationStatus,
} from "@/lib/schemas/spiritual";

type ActionResult = { error: string | null };

// ---- Bookmarks --------------------------------------------

export async function listBookmarks(): Promise<ScriptureBookmark[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("scripture_bookmarks")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []) as ScriptureBookmark[];
}

export async function createBookmark(input: BookmarkInput): Promise<ActionResult> {
  const parsed = bookmarkInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("scripture_bookmarks").insert({
    ...parsed.data,
    reference: parsed.data.reference.trim(),
    translation: parsed.data.translation?.trim() || null,
    scripture_text: parsed.data.scripture_text?.trim() || null,
    interpretation: parsed.data.interpretation?.trim() || null,
    questions: parsed.data.questions?.trim() || null,
    conclusions: parsed.data.conclusions?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateBookmark(
  id: string,
  input: BookmarkInput
): Promise<ActionResult> {
  const parsed = bookmarkInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("scripture_bookmarks")
    .select("memorized_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  const nextMemorizedAt =
    parsed.data.memorization_status === "memorized" && !existing?.memorized_at
      ? new Date().toISOString()
      : parsed.data.memorization_status !== "memorized"
      ? null
      : existing?.memorized_at;

  const { error } = await supabase
    .from("scripture_bookmarks")
    .update({
      ...parsed.data,
      reference: parsed.data.reference.trim(),
      translation: parsed.data.translation?.trim() || null,
      scripture_text: parsed.data.scripture_text?.trim() || null,
      interpretation: parsed.data.interpretation?.trim() || null,
      questions: parsed.data.questions?.trim() || null,
      conclusions: parsed.data.conclusions?.trim() || null,
      memorized_at: nextMemorizedAt,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function setBookmarkMemorization(
  id: string,
  status: MemorizationStatus
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("scripture_bookmarks")
    .update({
      memorization_status: status,
      memorized_at: status === "memorized" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteBookmark(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("scripture_bookmarks")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Prayers ----------------------------------------------

export async function listPrayers(): Promise<Prayer[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("prayers")
    .select("*")
    .is("deleted_at", null)
    .order("answered", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []) as Prayer[];
}

export async function createPrayer(input: PrayerInput): Promise<ActionResult> {
  const parsed = prayerInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("prayers").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    body: parsed.data.body?.trim() || null,
    answered_note: parsed.data.answered_note?.trim() || null,
    answered_at: parsed.data.answered ? new Date().toISOString() : null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updatePrayer(
  id: string,
  input: PrayerInput
): Promise<ActionResult> {
  const parsed = prayerInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("prayers")
    .select("answered_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  const nextAnsweredAt =
    parsed.data.answered && !existing?.answered_at
      ? new Date().toISOString()
      : !parsed.data.answered
      ? null
      : existing?.answered_at;

  const { error } = await supabase
    .from("prayers")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      body: parsed.data.body?.trim() || null,
      answered_note: parsed.data.answered_note?.trim() || null,
      answered_at: nextAnsweredAt,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function togglePrayerAnswered(
  id: string,
  answered: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("prayers")
    .update({
      answered,
      answered_at: answered ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deletePrayer(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("prayers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Reflections ------------------------------------------

export async function listReflections(): Promise<SpiritualReflection[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("spiritual_reflections")
    .select("*")
    .is("deleted_at", null)
    .order("reflection_date", { ascending: false });
  return (data ?? []) as SpiritualReflection[];
}

export async function createReflection(
  input: ReflectionInput
): Promise<ActionResult> {
  const parsed = reflectionInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("spiritual_reflections").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    content: parsed.data.content,
    scripture_reference: parsed.data.scripture_reference?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateReflection(
  id: string,
  input: ReflectionInput
): Promise<ActionResult> {
  const parsed = reflectionInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("spiritual_reflections")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      content: parsed.data.content,
      scripture_reference: parsed.data.scripture_reference?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteReflection(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("spiritual_reflections")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}