import { z } from "zod";

export const studySessionTypeSchema = z.enum([
  "focus",
  "short_break",
  "long_break",
  "custom",
]);

export const studySessionInputSchema = z.object({
  subject: z.string().min(1, "Subject required").max(100),
  topic: z.string().max(200).optional().nullable(),
  course_id: z.string().uuid().nullable().default(null),
  topic_id: z.string().uuid().nullable().default(null),
  session_type: studySessionTypeSchema.default("focus"),
  start_time: z.string().datetime(),
  end_time: z.string().datetime(),
  duration_minutes: z.number().int().positive(),
  status: z.string().default("completed"),
  notes: z.string().max(2000).optional().nullable(),
});

export type StudySessionInput = z.infer<typeof studySessionInputSchema>;

export type StudySession = {
  id: string;
  user_id: string;
  subject: string;
  topic: string | null;
  course_id: string | null;
  topic_id: string | null;
  session_type: z.infer<typeof studySessionTypeSchema>;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: string;
  notes: string | null;
  created_at: string;
};

export const studyGoalInputSchema = z.object({
  title: z.string().min(1, "Title required").max(100),
  target_minutes: z.number().int().positive(),
  period: z.enum(["daily", "weekly"]).default("daily"),
});

export type StudyGoalInput = z.infer<typeof studyGoalInputSchema>;

export type StudyGoal = {
  id: string;
  user_id: string;
  title: string;
  target_minutes: number;
  period: "daily" | "weekly";
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};