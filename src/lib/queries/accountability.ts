"use server";

import { createClient } from "@/lib/supabase/server";
import {
  dailyReviewInputSchema,
  type DailyReview,
  type DailyReviewInput,
} from "@/lib/schemas/accountability";

type ActionResult = { error: string | null };

export async function listReviews(limit = 60): Promise<DailyReview[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("daily_reviews")
    .select("*")
    .is("deleted_at", null)
    .order("review_date", { ascending: false })
    .limit(limit);
  return (data ?? []) as DailyReview[];
}

export async function getReviewByDate(
  date: string
): Promise<DailyReview | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("daily_reviews")
    .select("*")
    .eq("review_date", date)
    .is("deleted_at", null)
    .maybeSingle();
  return (data ?? null) as DailyReview | null;
}

export async function createReview(
  input: DailyReviewInput
): Promise<ActionResult> {
  const parsed = dailyReviewInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("daily_reviews").insert({
    ...parsed.data,
    went_well: parsed.data.went_well?.trim() || null,
    went_poorly: parsed.data.went_poorly?.trim() || null,
    tomorrow_priorities: parsed.data.tomorrow_priorities?.trim() || null,
    free_reflection: parsed.data.free_reflection?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateReview(
  id: string,
  input: DailyReviewInput
): Promise<ActionResult> {
  const parsed = dailyReviewInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("daily_reviews")
    .update({
      ...parsed.data,
      went_well: parsed.data.went_well?.trim() || null,
      went_poorly: parsed.data.went_poorly?.trim() || null,
      tomorrow_priorities: parsed.data.tomorrow_priorities?.trim() || null,
      free_reflection: parsed.data.free_reflection?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteReview(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("daily_reviews")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}