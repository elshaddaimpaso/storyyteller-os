"use server";

import { createClient } from "@/lib/supabase/server";
import type { HabitFrequency } from "@/lib/schemas/accountability";

export type WeekBucket = {
  week_start: string; // YYYY-MM-DD (Monday)
  label: string; // e.g. "Nov 3"
  created: number;
  completed: number;
};

export type HabitConsistency = {
  habit_id: string;
  name: string;
  frequency: HabitFrequency;
  target_per_period: number;
  days_logged: number;
  days_full: number;
  total_days: number;
  consistency_pct: number; // 0-100
};

export type ReviewWeek = {
  week_start: string;
  label: string;
  count: number;
};

export type AcademicProgress = {
  course_id: string;
  title: string;
  code: string | null;
  topic_total: number;
  topic_done: number;
  topic_in_progress: number;
  topic_needs_review: number;
  topic_not_started: number;
  upcoming_assessments: number;
};

export type StudySubjectInsight = {
  subject: string;
  sessions: number;
  minutes: number;
};

export type InsightsData = {
  generated_at: string;
  kpi: {
    tasks_completed_30: number;
    habit_consistency_14_pct: number;
    reviews_30: number;
    assessment_avg_pct: number | null;
  };
  tasks: {
    weekly: WeekBucket[];
    overdue_count: number;
    open_count: number;
  };
  habits: HabitConsistency[];
  accountability: {
    weekly_reviews: ReviewWeek[];
    mood_avg: number | null;
    energy_avg: number | null;
    reviews_in_window: number;
  };
  finance: {
    currency: string;
    this_month: { income: number; expense: number; net: number };
    last_month: { income: number; expense: number; net: number };
  };
  academic: AcademicProgress[];
  study: {
    sessions_30: number;
    focus_minutes_30: number;
    average_minutes: number;
    subject_count: number;
    top_subjects: StudySubjectInsight[];
  };
  activity: {
    notes_created_7: number;
    prayers_created_7: number;
    meetings_created_7: number;
    milestones_completed_7: number;
    transactions_created_7: number;
  };
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
function ymd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function addDays(d: Date, n: number): Date {
  const nd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  nd.setDate(nd.getDate() + n);
  return nd;
}
function startOfWeek(d: Date): Date {
  // Monday-based week
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  s.setDate(s.getDate() + diff);
  return s;
}
function weekLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function firstOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function lastOfPrevMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 0); // last day of prev month
}

export async function getInsights(): Promise<InsightsData> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const now = new Date();

  const empty: InsightsData = {
    generated_at: now.toISOString(),
    kpi: {
      tasks_completed_30: 0,
      habit_consistency_14_pct: 0,
      reviews_30: 0,
      assessment_avg_pct: null,
    },
    tasks: { weekly: [], overdue_count: 0, open_count: 0 },
    habits: [],
    accountability: {
      weekly_reviews: [],
      mood_avg: null,
      energy_avg: null,
      reviews_in_window: 0,
    },
    finance: {
      currency: "MWK",
      this_month: { income: 0, expense: 0, net: 0 },
      last_month: { income: 0, expense: 0, net: 0 },
    },
    academic: [],
    study: {
      sessions_30: 0,
      focus_minutes_30: 0,
      average_minutes: 0,
      subject_count: 0,
      top_subjects: [],
    },
    activity: {
      notes_created_7: 0,
      prayers_created_7: 0,
      meetings_created_7: 0,
      milestones_completed_7: 0,
      transactions_created_7: 0,
    },
  };

  if (!user) return empty;

  const today = ymd(now);
  const in30 = addDays(startOfDay(now), -30);
  const in14 = addDays(startOfDay(now), -14);
  const in7 = addDays(startOfDay(now), -7);
  const thisMonthStart = firstOfMonth(now);
  const lastMonthStart = firstOfMonth(lastOfPrevMonth(now));
  const lastMonthEnd = lastOfPrevMonth(now);
  const fourWeeksStart = addDays(startOfWeek(startOfDay(now)), -3 * 7);

  const [
    tasksRes,
    habitsRes,
    habitLogsRes,
    reviewsRes,
    assessmentsRes,
    studySessionsRes,
    thisMonthTxRes,
    lastMonthTxRes,
    coursesRes,
    modulesRes,
    topicsRes,
    upcomingAssessmentsRes,
    notes7Res,
    prayers7Res,
    meetings7Res,
    milestones7Res,
    tx7Res,
    profileRes,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, status, created_at, completed_at, due_at")
      .is("deleted_at", null)
      .gte("created_at", fourWeeksStart.toISOString()),
    supabase
      .from("habits")
      .select("id, name, frequency, target_per_period")
      .is("deleted_at", null)
      .order("created_at"),
    supabase
      .from("habit_logs")
      .select("habit_id, log_date, count")
      .gte("log_date", ymd(in14))
      .lte("log_date", today),
    supabase
      .from("daily_reviews")
      .select("id, review_date, mood, energy")
      .is("deleted_at", null)
      .gte("review_date", ymd(in30)),
    supabase
      .from("assessments")
      .select("id, score, max_score")
      .is("deleted_at", null)
      .not("score", "is", null)
      .not("max_score", "is", null),
    supabase
      .from("study_sessions")
      .select("subject, duration_minutes")
      .eq("session_type", "focus")
      .eq("status", "completed")
      .gte("start_time", in30.toISOString()),
    supabase
      .from("transactions")
      .select("kind, amount")
      .is("deleted_at", null)
      .gte("occurred_on", ymd(thisMonthStart))
      .lte("occurred_on", today),
    supabase
      .from("transactions")
      .select("kind, amount")
      .is("deleted_at", null)
      .gte("occurred_on", ymd(lastMonthStart))
      .lte("occurred_on", ymd(lastMonthEnd)),
    supabase
      .from("courses")
      .select("id, title, code")
      .is("deleted_at", null)
      .order("created_at"),
    supabase
      .from("modules")
      .select("id, course_id")
      .is("deleted_at", null),
    supabase
      .from("topics")
      .select("id, module_id, status")
      .is("deleted_at", null),
    supabase
      .from("assessments")
      .select("id, course_id, scheduled_at")
      .is("deleted_at", null)
      .gte("scheduled_at", now.toISOString())
      .lt("scheduled_at", addDays(startOfDay(now), 30).toISOString()),
    supabase
      .from("notes")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("created_at", in7.toISOString()),
    supabase
      .from("prayers")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("created_at", in7.toISOString()),
    supabase
      .from("meetings")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("created_at", in7.toISOString()),
    supabase
      .from("project_milestones")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .not("completed_at", "is", null)
      .gte("completed_at", in7.toISOString()),
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("created_at", in7.toISOString()),
    supabase.from("profiles").select("currency").eq("id", user.id).single(),
  ]);

  // ---- KPI: tasks -------------------------------------------
  const tasks = tasksRes.data ?? [];
  const completed30 = tasks.filter(
    (t) => t.completed_at && new Date(t.completed_at) >= in30
  ).length;
  const openCount = tasks.filter(
    (t) => t.status === "todo" || t.status === "in_progress"
  ).length;
  const overdueCount = tasks.filter(
    (t) =>
      t.due_at &&
      new Date(t.due_at) < startOfDay(now) &&
      t.status !== "done" &&
      t.status !== "archived"
  ).length;

  // ---- Weekly task buckets ---------------------------------
  const weekStarts: Date[] = [];
  for (let i = 3; i >= 0; i--) {
    weekStarts.push(addDays(startOfWeek(startOfDay(now)), -i * 7));
  }
  const weekly: WeekBucket[] = weekStarts.map((w) => ({
    week_start: ymd(w),
    label: weekLabel(w),
    created: 0,
    completed: 0,
  }));
  for (const t of tasks) {
    const createdWs = ymd(startOfWeek(new Date(t.created_at)));
    const bucketC = weekly.find((w) => w.week_start === createdWs);
    if (bucketC) bucketC.created++;
    if (t.completed_at) {
      const doneWs = ymd(startOfWeek(new Date(t.completed_at)));
      const bucketD = weekly.find((w) => w.week_start === doneWs);
      if (bucketD) bucketD.completed++;
    }
  }

  // ---- Habits consistency ----------------------------------
  const habits = habitsRes.data ?? [];
  const logs = habitLogsRes.data ?? [];
  const logsByHabit: Record<string, { day: string; count: number }[]> = {};
  for (const l of logs) {
    (logsByHabit[l.habit_id] ??= []).push({
      day: l.log_date,
      count: l.count,
    });
  }
  const totalDays = 14;
  const habitConsistency: HabitConsistency[] = habits.map((h) => {
    const entries = logsByHabit[h.id] ?? [];
    const daysLogged = entries.filter((e) => e.count > 0).length;
    const daysFull = entries.filter(
      (e) => e.count >= h.target_per_period
    ).length;
    const consistency =
      h.frequency === "daily"
        ? Math.round((daysLogged / totalDays) * 100)
        : Math.min(
            100,
            Math.round((daysLogged / (2 * h.target_per_period)) * 100)
          );
    return {
      habit_id: h.id,
      name: h.name,
      frequency: h.frequency,
      target_per_period: h.target_per_period,
      days_logged: daysLogged,
      days_full: daysFull,
      total_days: totalDays,
      consistency_pct: consistency,
    };
  });
  const habitConsistencyAvg =
    habitConsistency.length > 0
      ? Math.round(
          habitConsistency.reduce((s, h) => s + h.consistency_pct, 0) /
            habitConsistency.length
        )
      : 0;

  // ---- Accountability ---------------------------------------
  const reviews = reviewsRes.data ?? [];
  const moodVals = reviews
    .map((r) => r.mood)
    .filter((v): v is number => v != null);
  const energyVals = reviews
    .map((r) => r.energy)
    .filter((v): v is number => v != null);
  const moodAvg =
    moodVals.length > 0
      ? Math.round((moodVals.reduce((s, v) => s + v, 0) / moodVals.length) * 10) / 10
      : null;
  const energyAvg =
    energyVals.length > 0
      ? Math.round(
          (energyVals.reduce((s, v) => s + v, 0) / energyVals.length) * 10
        ) / 10
      : null;

  const reviewWeeks: ReviewWeek[] = weekStarts.map((w) => ({
    week_start: ymd(w),
    label: weekLabel(w),
    count: 0,
  }));
  for (const r of reviews) {
    const rWs = ymd(startOfWeek(new Date(r.review_date + "T00:00:00")));
    const bucket = reviewWeeks.find((w) => w.week_start === rWs);
    if (bucket) bucket.count++;
  }

  // ---- Assessment average -----------------------------------
  const assessments = assessmentsRes.data ?? [];
  let scoreSum = 0;
  let maxSum = 0;
  for (const a of assessments) {
    const sc = a.score != null ? Number(a.score) : null;
    const mx = a.max_score != null ? Number(a.max_score) : null;
    if (sc != null && mx != null && mx > 0) {
      scoreSum += sc;
      maxSum += mx;
    }
  }
  const assessmentAvgPct = maxSum > 0 ? Math.round((scoreSum / maxSum) * 100) : null;

  // ---- Study insights --------------------------------------
  const studySessions = studySessionsRes.data ?? [];
  const subjectTotals = new Map<string, StudySubjectInsight>();
  let focusMinutes = 0;
  for (const session of studySessions) {
    const minutes = Number(session.duration_minutes) || 0;
    focusMinutes += minutes;
    const subject = session.subject.trim() || "Unspecified";
    const total = subjectTotals.get(subject) ?? { subject, sessions: 0, minutes: 0 };
    total.sessions++;
    total.minutes += minutes;
    subjectTotals.set(subject, total);
  }
  const topSubjects = [...subjectTotals.values()]
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 5);

  // ---- Finance ----------------------------------------------
  const currency = profileRes.data?.currency ?? "MWK";
  const sum = (rows: { kind: string; amount: string | number }[]) => {
    let income = 0;
    let expense = 0;
    for (const r of rows) {
      const amt = Number(r.amount);
      if (r.kind === "income") income += amt;
      else expense += amt;
    }
    return { income, expense, net: income - expense };
  };
  const thisMonth = sum(thisMonthTxRes.data ?? []);
  const lastMonth = sum(lastMonthTxRes.data ?? []);

  // ---- Academic progress ------------------------------------
  const courses = coursesRes.data ?? [];
  const modules = modulesRes.data ?? [];
  const topics = topicsRes.data ?? [];
  const upcomingAssessments = upcomingAssessmentsRes.data ?? [];

  const modulesByCourse: Record<string, string[]> = {};
  for (const m of modules) {
    (modulesByCourse[m.course_id] ??= []).push(m.id);
  }
  const topicIdsByModule: Record<string, string[]> = {};
  for (const t of topics) {
    (topicIdsByModule[t.module_id] ??= []).push(t.id);
  }
  const topicById = new Map(topics.map((t) => [t.id, t]));

  const academic: AcademicProgress[] = courses.map((c) => {
    const courseModules = modulesByCourse[c.id] ?? [];
    let total = 0;
    let done = 0;
    let inProgress = 0;
    let needsReview = 0;
    let notStarted = 0;
    for (const modId of courseModules) {
      for (const tid of topicIdsByModule[modId] ?? []) {
        const t = topicById.get(tid);
        if (!t) continue;
        total++;
        if (t.status === "completed") done++;
        else if (t.status === "in_progress") inProgress++;
        else if (t.status === "needs_review") needsReview++;
        else notStarted++;
      }
    }
    const upcoming = upcomingAssessments.filter(
      (a) => a.course_id === c.id
    ).length;
    return {
      course_id: c.id,
      title: c.title,
      code: c.code,
      topic_total: total,
      topic_done: done,
      topic_in_progress: inProgress,
      topic_needs_review: needsReview,
      topic_not_started: notStarted,
      upcoming_assessments: upcoming,
    };
  });

  // ---- Activity counts --------------------------------------
  const activity = {
    notes_created_7: notes7Res.count ?? 0,
    prayers_created_7: prayers7Res.count ?? 0,
    meetings_created_7: meetings7Res.count ?? 0,
    milestones_completed_7: milestones7Res.count ?? 0,
    transactions_created_7: tx7Res.count ?? 0,
  };

  return {
    generated_at: now.toISOString(),
    kpi: {
      tasks_completed_30: completed30,
      habit_consistency_14_pct: habitConsistencyAvg,
      reviews_30: reviews.length,
      assessment_avg_pct: assessmentAvgPct,
    },
    tasks: {
      weekly,
      overdue_count: overdueCount,
      open_count: openCount,
    },
    habits: habitConsistency,
    accountability: {
      weekly_reviews: reviewWeeks,
      mood_avg: moodAvg,
      energy_avg: energyAvg,
      reviews_in_window: reviews.length,
    },
    finance: {
      currency,
      this_month: thisMonth,
      last_month: lastMonth,
    },
    academic,
    study: {
      sessions_30: studySessions.length,
      focus_minutes_30: focusMinutes,
      average_minutes:
        studySessions.length > 0 ? Math.round(focusMinutes / studySessions.length) : 0,
      subject_count: subjectTotals.size,
      top_subjects: topSubjects,
    },
    activity,
  };
}