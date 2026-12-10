"use server";

import { createClient } from "@/lib/supabase/server";
import { eventInputSchema, type CalendarEvent, type EventInput } from "@/lib/schemas/productivity";

type ActionResult = { error: string | null };

export async function fetchEvents(): Promise<CalendarEvent[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("calendar_events")
    .select("*")
    .is("deleted_at", null)
    .order("starts_at", { ascending: true });
  return (data ?? []) as CalendarEvent[];
}

export async function createEvent(input: EventInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const parsed = eventInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await supabase.from("calendar_events").insert({
    ...parsed.data,
    description: parsed.data.description?.trim() || null,
    location: parsed.data.location?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateEvent(id: string, input: EventInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const parsed = eventInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await supabase
    .from("calendar_events")
    .update({
      ...parsed.data,
      description: parsed.data.description?.trim() || null,
      location: parsed.data.location?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("calendar_events")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}