"use server";

import { createClient } from "@/lib/supabase/server";
import {
  isWebPushConfigured,
  sendWebPushNotifications,
} from "@/lib/notifications/web-push";
import {
  isFcmConfigured,
  sendFcmNotifications,
} from "@/lib/notifications/fcm";
import type { Notification } from "@/lib/schemas/notifications";

type ActionResult = { error: string | null };
type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function zonedDateParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "0";
  return {
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
  };
}

function zonedDateString(date: Date, timezone: string) {
  const { year, month, day } = zonedDateParts(date, timezone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

function zonedMidnightUtc(date: Date, timezone: string) {
  const { year, month, day } = zonedDateParts(date, timezone);
  return new Date(Date.UTC(year, month - 1, day)).toISOString();
}

// ---- Read ---------------------------------------------------

export async function listNotifications(limit = 50): Promise<Notification[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .is("dismissed_at", null)
    .order("read_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Notification[];
}

export async function getUnreadNotifications(
  limit = 5
): Promise<{ notifications: Notification[]; count: number }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { notifications: [], count: 0 };

  const [listRes, countRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .is("dismissed_at", null)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("dismissed_at", null)
      .is("read_at", null),
  ]);

  return {
    notifications: (listRes.data ?? []) as Notification[],
    count: countRes.count ?? 0,
  };
}

// ---- Mutations ----------------------------------------------

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  return { error: error?.message ?? null };
}

export async function dismissNotification(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  const { error } = await supabase
    .from("notifications")
    .update({ dismissed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  return { error: error?.message ?? null };
}

// ---- Deterministic generator --------------------------------

// Public entry — safe to call from a normal Server Component or action.
export async function generateNotificationsForUser(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };
  return generateNotificationsForUserWithClient(supabase, user.id);
}

// Variant that accepts an already-built client + user id.
// Use this from inside `after()` — cookies() must NOT be called there.
export async function generateNotificationsForUserWithClient(
  supabase: SupabaseServerClient,
  userId: string
): Promise<ActionResult> {
  const now = new Date();
  const profile = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();
  const timezone =
    typeof profile.data?.timezone === "string"
      ? profile.data.timezone
      : "Africa/Blantyre";
  const today = zonedDateString(now, timezone);
  const todayStart = zonedMidnightUtc(now, timezone);
  const todayParts = zonedDateParts(now, timezone);
  const todayEnd = new Date(Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + 1)).toISOString();
  const weekEnd = new Date(Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + 8)).toISOString();

  const [
    tasksDueTodayRes,
    tasksOverdueRes,
    assessmentsSoonRes,
    followUpsDueRes,
    milestonesOverdueRes,
    dailyHabitsRes,
    todayHabitLogsRes,
    todayReviewRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .gte("due_at", todayStart)
      .lt("due_at", todayEnd)
      .neq("status", "done")
      .neq("status", "archived"),
    supabase
      .from("tasks")
      .select("id, title, due_at")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .lt("due_at", todayStart)
      .neq("status", "done")
      .neq("status", "archived"),
    supabase
      .from("assessments")
      .select("id, title, scheduled_at, course_id")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .gte("scheduled_at", now.toISOString())
      .lt("scheduled_at", weekEnd),
    supabase
      .from("follow_ups")
      .select("id, title, due_on")
      .eq("user_id", userId)
      .eq("status", "open")
      .is("deleted_at", null)
      .lte("due_on", today),
    supabase
      .from("project_milestones")
      .select("id, title, due_on, project_id")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .is("completed_at", null)
      .lt("due_on", today),
    supabase
      .from("habits")
      .select("id, name")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .eq("frequency", "daily"),
    supabase
      .from("habit_logs")
      .select("habit_id, count")
      .eq("user_id", userId)
      .eq("log_date", today),
    supabase
      .from("daily_reviews")
      .select("id")
      .eq("user_id", userId)
      .eq("review_date", today)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  type Row = {
    kind: string;
    title: string;
    body: string | null;
    link_path: string | null;
    dedupe_key: string;
  };
  const rows: Row[] = [];

  for (const t of tasksDueTodayRes.data ?? []) {
    rows.push({
      kind: "task_due_today",
      title: `Task due today: ${t.title}`,
      body: null,
      link_path: "/tasks",
      dedupe_key: `task_due_today:${t.id}:${today}`,
    });
  }

  for (const t of tasksOverdueRes.data ?? []) {
    const due = t.due_at ? new Date(t.due_at).toLocaleDateString() : "—";
    rows.push({
      kind: "task_overdue",
      title: `Overdue task: ${t.title}`,
      body: `Was due ${due}`,
      link_path: "/tasks",
      dedupe_key: `task_overdue:${t.id}:${today}`,
    });
  }

  for (const a of assessmentsSoonRes.data ?? []) {
    const when = a.scheduled_at
      ? new Date(a.scheduled_at).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
    rows.push({
      kind: "assessment_soon",
      title: `Assessment soon: ${a.title}`,
      body: `Scheduled ${when}`,
      link_path: a.course_id ? `/academic/view?id=${a.course_id}` : "/academic",
      dedupe_key: `assessment_soon:${a.id}:${today}`,
    });
  }

  for (const f of followUpsDueRes.data ?? []) {
    rows.push({
      kind: "follow_up_due",
      title: `Follow-up due: ${f.title}`,
      body: `Was due ${f.due_on}`,
      link_path: "/relationships",
      dedupe_key: `follow_up_due:${f.id}:${today}`,
    });
  }

  for (const m of milestonesOverdueRes.data ?? []) {
    rows.push({
      kind: "milestone_overdue",
      title: `Milestone overdue: ${m.title}`,
      body: `Was due ${m.due_on}`,
      link_path: `/projects/view?id=${m.project_id}`,
      dedupe_key: `milestone_overdue:${m.id}:${today}`,
    });
  }

  const loggedToday = new Set(
    (todayHabitLogsRes.data ?? [])
      .filter((l) => l.count > 0)
      .map((l) => l.habit_id)
  );
  for (const h of dailyHabitsRes.data ?? []) {
    if (!loggedToday.has(h.id)) {
      rows.push({
        kind: "habit_reminder",
        title: `Habit not logged: ${h.name}`,
        body: null,
        link_path: "/accountability",
        dedupe_key: `habit_reminder:${h.id}:${today}`,
      });
    }
  }

  const hour = now.getHours();
  if (hour >= 18 && !todayReviewRes.data) {
    rows.push({
      kind: "review_missing",
      title: "Daily review not yet recorded",
      body: "Take 2 minutes to close the day.",
      link_path: "/accountability",
      dedupe_key: `review_missing:${today}`,
    });
  }

  if (rows.length > 0) {
    const { error } = await supabase.from("notifications").upsert(
      rows.map((r) => ({ ...r, user_id: userId })),
      { onConflict: "user_id,dedupe_key", ignoreDuplicates: true }
    );
    if (error) return { error: error.message };
  }

  if (isWebPushConfigured()) {
    const recentCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: pendingPush, error: pendingPushError } = await supabase
      .from("notifications")
      .select("id, title, body, link_path")
      .eq("user_id", userId)
      .is("push_processed_at", null)
      .is("dismissed_at", null)
      .gte("created_at", recentCutoff)
      .order("created_at", { ascending: false })
      .limit(100);
    if (pendingPushError) return { error: pendingPushError.message };

    if (pendingPush?.length) {
      try {
        await sendWebPushNotifications(supabase, userId, pendingPush);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Web Push delivery failed.";
        console.error("Web Push delivery failed:", message);
        return { error: message };
      }

      const { error: processedError } = await supabase
        .from("notifications")
        .update({ push_processed_at: now.toISOString() })
        .eq("user_id", userId)
        .in("id", pendingPush.map((notification) => notification.id));
      if (processedError) return { error: processedError.message };
    }
  }

  if (isFcmConfigured()) {
    const recentCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: pendingPush, error: pendingPushError } = await supabase
      .from("notifications")
      .select("id, title, body, link_path")
      .eq("user_id", userId)
      .is("fcm_push_processed_at", null)
      .is("dismissed_at", null)
      .gte("created_at", recentCutoff)
      .order("created_at", { ascending: false })
      .limit(100);
    if (pendingPushError) return { error: pendingPushError.message };

    if (pendingPush?.length) {
      try {
        await sendFcmNotifications(supabase, userId, pendingPush);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Firebase push delivery failed.";
        console.error("Firebase push delivery failed:", message);
        return { error: message };
      }

      const { error: processedError } = await supabase
        .from("notifications")
        .update({ fcm_push_processed_at: now.toISOString() })
        .eq("user_id", userId)
        .in("id", pendingPush.map((notification) => notification.id));
      if (processedError) return { error: processedError.message };
    }
  }

  await supabase
    .from("automation_runs")
    .upsert(
      { user_id: userId, notifications_last_run: new Date().toISOString() },
      { onConflict: "user_id" }
    );

  return { error: null };
}

export async function getNotificationsLastRun(): Promise<Date | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("automation_runs")
    .select("notifications_last_run")
    .eq("user_id", user.id)
    .maybeSingle();
  return data?.notifications_last_run
    ? new Date(data.notifications_last_run)
    : null;
}