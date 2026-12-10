export type NotificationKind =
  | "task_due_today"
  | "task_overdue"
  | "assessment_soon"
  | "follow_up_due"
  | "milestone_overdue"
  | "habit_reminder"
  | "review_missing";

export type Notification = {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  link_path: string | null;
  dedupe_key: string;
  read_at: string | null;
  dismissed_at: string | null;
  created_at: string;
};