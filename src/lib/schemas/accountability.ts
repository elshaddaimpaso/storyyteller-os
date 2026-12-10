import { z } from "zod";

export const dailyReviewInputSchema = z.object({
  review_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  mood: z.number().int().min(1).max(5).optional().nullable(),
  energy: z.number().int().min(1).max(5).optional().nullable(),
  went_well: z.string().max(5000).optional().nullable(),
  went_poorly: z.string().max(5000).optional().nullable(),
  tomorrow_priorities: z.string().max(2000).optional().nullable(),
  free_reflection: z.string().max(20000).optional().nullable(),
});
export type DailyReviewInput = z.infer<typeof dailyReviewInputSchema>;

export type DailyReview = {
  id: string;
  user_id: string;
  review_date: string;
  mood: number | null;
  energy: number | null;
  went_well: string | null;
  went_poorly: string | null;
  tomorrow_priorities: string | null;
  free_reflection: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

// ---- Habits ------------------------------------------------

export const habitFrequencySchema = z.enum(["daily", "weekly"]);
export type HabitFrequency = z.infer<typeof habitFrequencySchema>;

export const habitInputSchema = z.object({
  name: z.string().min(1, "Name required").max(100),
  description: z.string().max(2000).optional().nullable(),
  frequency: habitFrequencySchema.default("daily"),
  target_per_period: z.number().int().min(1).max(1000).default(1),
});
export type HabitInput = z.infer<typeof habitInputSchema>;

export const habitLogInputSchema = z.object({
  habit_id: z.string().uuid(),
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  count: z.number().int().min(0).max(10000),
  notes: z.string().max(2000).optional().nullable(),
});
export type HabitLogInput = z.infer<typeof habitLogInputSchema>;

export type Habit = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  frequency: HabitFrequency;
  target_per_period: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HabitLog = {
  id: string;
  user_id: string;
  habit_id: string;
  log_date: string;
  count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

// ---- Commitments -------------------------------------------

export const commitmentStatusSchema = z.enum(["open", "done", "dropped"]);
export type CommitmentStatus = z.infer<typeof commitmentStatusSchema>;

export const commitmentInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(5000).optional().nullable(),
  owner: z.string().max(200).optional().nullable(),
  deadline: z.string().datetime().optional().nullable(),
  status: commitmentStatusSchema.default("open"),
});
export type CommitmentInput = z.infer<typeof commitmentInputSchema>;

export type Commitment = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  owner: string | null;
  deadline: string | null;
  status: CommitmentStatus;
  completed_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};