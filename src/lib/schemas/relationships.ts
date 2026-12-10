import { z } from "zod";

export const followUpStatusSchema = z.enum(["open", "done", "skipped"]);
export type FollowUpStatus = z.infer<typeof followUpStatusSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const contactInputSchema = z.object({
  name: z.string().min(1, "Name required").max(200),
  relationship: z.string().max(100).optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  email: z.string().max(200).optional().nullable().or(z.literal("")),
  important_date: isoDate.optional().nullable(),
  important_date_label: z.string().max(50).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});
export type ContactInput = z.infer<typeof contactInputSchema>;

export const followUpInputSchema = z.object({
  contact_id: z.string().uuid().nullable(),
  title: z.string().min(1, "Title required").max(200),
  due_on: isoDate,
  status: followUpStatusSchema.default("open"),
  notes: z.string().max(2000).optional().nullable(),
});
export type FollowUpInput = z.infer<typeof followUpInputSchema>;

export const meetingInputSchema = z.object({
  contact_id: z.string().uuid().nullable(),
  occurred_on: isoDate,
  summary: z.string().min(1, "Summary required").max(10000),
  action_items: z.string().max(5000).optional().nullable(),
});
export type MeetingInput = z.infer<typeof meetingInputSchema>;

export type Contact = {
  id: string;
  user_id: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  email: string | null;
  important_date: string | null;
  important_date_label: string | null;
  notes: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FollowUp = {
  id: string;
  user_id: string;
  contact_id: string | null;
  title: string;
  due_on: string;
  status: FollowUpStatus;
  notes: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Meeting = {
  id: string;
  user_id: string;
  contact_id: string | null;
  occurred_on: string;
  summary: string;
  action_items: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};