import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in_progress", "done", "archived"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const taskRecurrenceSchema = z.enum(["none", "daily", "weekly", "monthly"]);

export const taskInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  description: z.string().max(5000).optional().nullable(),
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  due_at: z.string().datetime().optional().nullable(),
  scheduled_start: z.string().datetime().optional().nullable(),
  scheduled_end: z.string().datetime().optional().nullable(),
  estimated_minutes: z.number().int().positive().optional().nullable(),
  project_id: z.string().uuid().optional().nullable(),
  parent_task_id: z.string().uuid().optional().nullable(),
  recurrence_rule: taskRecurrenceSchema.default("none"),
  recurrence_end_at: z.string().datetime().optional().nullable(),
});

export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskRecurrence = z.infer<typeof taskRecurrenceSchema>;

export type Task = {
  id: string;
  user_id: string;
  project_id: string | null;
  parent_task_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  estimated_minutes: number | null;
  recurrence_rule: TaskRecurrence;
  recurrence_end_at: string | null;
  completed_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export const eventInputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  all_day: z.boolean().default(false),
});

export type EventInput = z.infer<typeof eventInputSchema>;

export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};