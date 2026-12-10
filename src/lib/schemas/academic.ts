import { z } from "zod";

export const topicStatusSchema = z.enum([
  "not_started",
  "in_progress",
  "needs_review",
  "completed",
]);
export const topicDifficultySchema = z.enum(["easy", "medium", "hard"]);
export const assessmentKindSchema = z.enum([
  "quiz",
  "test",
  "exam",
  "assignment",
  "practical",
]);

export type TopicStatus = z.infer<typeof topicStatusSchema>;
export type TopicDifficulty = z.infer<typeof topicDifficultySchema>;
export type AssessmentKind = z.infer<typeof assessmentKindSchema>;

export const courseInputSchema = z.object({
  code: z.string().max(40).optional().nullable(),
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(5000).optional().nullable(),
});
export type CourseInput = z.infer<typeof courseInputSchema>;

export const moduleInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(5000).optional().nullable(),
  order_index: z.number().int().min(0).default(0),
});
export type ModuleInput = z.infer<typeof moduleInputSchema>;

export const topicInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(5000).optional().nullable(),
  status: topicStatusSchema.default("not_started"),
  difficulty: topicDifficultySchema.default("medium"),
  order_index: z.number().int().min(0).default(0),
});
export type TopicInput = z.infer<typeof topicInputSchema>;

export const lectureInputSchema = z.object({
  module_id: z.string().uuid().optional().nullable(),
  title: z.string().min(1, "Title required").max(200),
  notes: z.string().max(20000).optional().nullable(),
  delivered_at: z.string().datetime().optional().nullable(),
});
export type LectureInput = z.infer<typeof lectureInputSchema>;

export const assessmentInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  kind: assessmentKindSchema.default("test"),
  scheduled_at: z.string().datetime().optional().nullable(),
  max_score: z.number().nonnegative().optional().nullable(),
  score: z.number().nonnegative().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});
export type AssessmentInput = z.infer<typeof assessmentInputSchema>;

export type Course = {
  id: string;
  user_id: string;
  code: string | null;
  title: string;
  description: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Module = {
  id: string;
  user_id: string;
  course_id: string;
  title: string;
  description: string | null;
  order_index: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Topic = {
  id: string;
  user_id: string;
  module_id: string;
  title: string;
  description: string | null;
  status: TopicStatus;
  difficulty: TopicDifficulty;
  order_index: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Lecture = {
  id: string;
  user_id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  notes: string | null;
  delivered_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Assessment = {
  id: string;
  user_id: string;
  course_id: string;
  title: string;
  kind: AssessmentKind;
  scheduled_at: string | null;
  max_score: number | null;
  score: number | null;
  notes: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};