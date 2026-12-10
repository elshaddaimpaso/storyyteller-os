"use server";

import { createClient } from "@/lib/supabase/server";
import {
  contactInputSchema,
  followUpInputSchema,
  meetingInputSchema,
  type ContactInput,
  type FollowUpInput,
  type MeetingInput,
  type Contact,
  type FollowUp,
  type Meeting,
  type FollowUpStatus,
} from "@/lib/schemas/relationships";

type ActionResult = { error: string | null };

// ---- Contacts ----------------------------------------------

export async function listContacts(): Promise<Contact[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("contacts")
    .select("*")
    .is("deleted_at", null)
    .order("name");
  return (data ?? []) as Contact[];
}

export async function createContact(input: ContactInput): Promise<ActionResult> {
  const parsed = contactInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("contacts").insert({
    ...parsed.data,
    name: parsed.data.name.trim(),
    relationship: parsed.data.relationship?.trim() || null,
    phone: parsed.data.phone?.trim() || null,
    email: parsed.data.email?.trim() || null,
    important_date: parsed.data.important_date || null,
    important_date_label: parsed.data.important_date_label?.trim() || null,
    notes: parsed.data.notes?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateContact(id: string, input: ContactInput): Promise<ActionResult> {
  const parsed = contactInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("contacts")
    .update({
      ...parsed.data,
      name: parsed.data.name.trim(),
      relationship: parsed.data.relationship?.trim() || null,
      phone: parsed.data.phone?.trim() || null,
      email: parsed.data.email?.trim() || null,
      important_date: parsed.data.important_date || null,
      important_date_label: parsed.data.important_date_label?.trim() || null,
      notes: parsed.data.notes?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteContact(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("contacts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Follow-ups --------------------------------------------

export async function listFollowUps(): Promise<FollowUp[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("follow_ups")
    .select("*")
    .is("deleted_at", null)
    .order("status")
    .order("due_on", { ascending: true });
  return (data ?? []) as FollowUp[];
}

export async function createFollowUp(input: FollowUpInput): Promise<ActionResult> {
  const parsed = followUpInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("follow_ups").insert({
    ...parsed.data,
    title: parsed.data.title.trim(),
    notes: parsed.data.notes?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateFollowUp(id: string, input: FollowUpInput): Promise<ActionResult> {
  const parsed = followUpInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("follow_ups")
    .update({
      ...parsed.data,
      title: parsed.data.title.trim(),
      notes: parsed.data.notes?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function setFollowUpStatus(id: string, status: FollowUpStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("follow_ups")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteFollowUp(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("follow_ups")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Meetings ----------------------------------------------

export async function listMeetings(): Promise<Meeting[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("meetings")
    .select("*")
    .is("deleted_at", null)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []) as Meeting[];
}

export async function createMeeting(input: MeetingInput): Promise<ActionResult> {
  const parsed = meetingInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase.from("meetings").insert({
    ...parsed.data,
    summary: parsed.data.summary.trim(),
    action_items: parsed.data.action_items?.trim() || null,
    user_id: user.id,
  });
  return { error: error?.message ?? null };
}

export async function updateMeeting(id: string, input: MeetingInput): Promise<ActionResult> {
  const parsed = meetingInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("meetings")
    .update({
      ...parsed.data,
      summary: parsed.data.summary.trim(),
      action_items: parsed.data.action_items?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function deleteMeeting(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("meetings")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}