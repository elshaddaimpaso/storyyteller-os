import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  DailyReview,
  Habit,
  HabitLog,
  Commitment,
} from "@/lib/schemas/accountability";
import { AccountabilityClient } from "./accountability-client";

function todayLocalDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateMinusDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const today = todayLocalDate();
  const historyStart = dateMinusDays(today, 13);

  const [reviewsRes, habitsRes, habitLogsRes, commitmentsRes] =
    await Promise.all([
      supabase
        .from("daily_reviews")
        .select("*")
        .is("deleted_at", null)
        .order("review_date", { ascending: false })
        .limit(60),
      supabase
        .from("habits")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: true }),
      supabase
        .from("habit_logs")
        .select("*")
        .gte("log_date", historyStart)
        .lte("log_date", today)
        .order("log_date", { ascending: false }),
      supabase
        .from("commitments")
        .select("*")
        .is("deleted_at", null)
        .order("status", { ascending: true })
        .order("deadline", { ascending: true, nullsFirst: false }),
    ]);

  const reviews = (reviewsRes.data ?? []) as DailyReview[];
  const habits = (habitsRes.data ?? []) as Habit[];
  const habitLogs = (habitLogsRes.data ?? []) as HabitLog[];
  const commitments = (commitmentsRes.data ?? []) as Commitment[];

  // Precompute last 14 dates (ascending) for the mini grid
  const last14Dates: string[] = [];
  for (let i = 13; i >= 0; i--) {
    last14Dates.push(dateMinusDays(today, i));
  }

  return (
    <AccountabilityClient
      today={today}
      initialReviews={reviews}
      initialHabits={habits}
      initialHabitLogs={habitLogs}
      initialCommitments={commitments}
      last14Dates={last14Dates}
    />
  );
}