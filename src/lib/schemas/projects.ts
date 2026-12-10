import { z } from "zod";

export const projectStatusSchema = z.enum([
  "active",
  "on_hold",
  "completed",
  "archived",
]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const projectInputSchema = z.object({
  name: z.string().min(1, "Name required").max(200),
  description: z.string().max(5000).optional().nullable(),
  objective: z.string().max(2000).optional().nullable(),
  status: projectStatusSchema.default("active"),
  start_date: isoDate.optional().nullable(),
  target_date: isoDate.optional().nullable(),
});
export type ProjectInput = z.infer<typeof projectInputSchema>;

export const milestoneInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(2000).optional().nullable(),
  due_on: isoDate.optional().nullable(),
  order_index: z.number().int().min(0).default(0),
});
export type MilestoneInput = z.infer<typeof milestoneInputSchema>;

export type Project = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  objective: string | null;
  status: ProjectStatus;
  start_date: string | null;
  target_date: string | null;
  completed_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Milestone = {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_on: string | null;
  completed_at: string | null;
  order_index: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProjectWithStats = Project & {
  milestone_total: number;
  milestone_done: number;
  task_total: number;
  task_done: number;
};