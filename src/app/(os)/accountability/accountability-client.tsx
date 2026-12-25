"use client";

import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useMutation } from "@tanstack/react-query";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import { upsertHabitLog } from "@/lib/local-db/accountability-repository";
import { ReviewsTab } from "./reviews-tab";
import { HabitsTab } from "./habits-tab";
import { CommitmentsTab } from "./commitments-tab";

type Tab = "today" | "reviews" | "habits" | "commitments";

export function AccountabilityClient({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>("today");

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const reviews = useLiveQuery(() => db.daily_reviews.where("user_id").equals(userId).filter(r => r._sync_status !== "deleted").reverse().sortBy("review_date"), [userId], []);
  const habits = useLiveQuery(() => db.habits.where("user_id").equals(userId).filter(h => h._sync_status !== "deleted").toArray(), [userId], []);
  const habitLogs = useLiveQuery(() => db.habit_logs.where("user_id").equals(userId).filter(l => l._sync_status !== "deleted").toArray(), [userId], []);
  const commitments = useLiveQuery(() => db.commitments.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(), [userId], []);
  const todayLog = useMutation({
    mutationFn: (input: Parameters<typeof upsertHabitLog>[1]) => upsertHabitLog(userId, input),
  });

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const last14Dates: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last14Dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }
  const habitCounts = (habitId: string, frequency: "daily" | "weekly") => {
    const todayCount = habitLogs.find((log) => log.habit_id === habitId && log.log_date === today)?.count ?? 0;
    if (frequency === "daily") return { todayCount, progress: todayCount };
    const weekStart = new Date(`${today}T12:00:00`);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const weekStartKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, "0")}-${String(weekStart.getDate()).padStart(2, "0")}`;
    const progress = habitLogs
      .filter((log) => log.habit_id === habitId && log.log_date >= weekStartKey && log.log_date <= today)
      .reduce((total, log) => total + log.count, 0);
    return { todayCount, progress };
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Accountability</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Reflection without punishment. Consistency over intensity.
        </p>
      </div>

      <div className="flex gap-1 border-b">
        {(["today", "reviews", "habits", "commitments"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === t ? "border-[var(--accent-primary)] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Habits complete</p>
              <p className="mt-1 text-2xl font-semibold">
                {habits.filter((habit) => {
                  return habitCounts(habit.id, habit.frequency).progress >= habit.target_per_period;
                }).length}
                <span className="text-sm text-muted-foreground"> / {habits.length}</span>
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Open commitments</p>
              <p className="mt-1 text-2xl font-semibold">{commitments.filter((item) => item.status === "open").length}</p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Daily reflection</p>
              <p className="mt-1 text-sm font-semibold">
                {reviews.some((review) => review.review_date === today) ? "Recorded" : "Not recorded"}
              </p>
            </div>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Today&apos;s habits</h2>
                <p className="text-xs text-muted-foreground">A quick, gentle check-in.</p>
              </div>
              <button type="button" onClick={() => setTab("habits")} className="text-xs text-[var(--accent-primary)] hover:underline">
                View habit history
              </button>
            </div>
            {habits.length ? (
              <ul className="divide-y divide-white/5">
                {habits.map((habit) => {
                  const target = habit.target_per_period;
                  const { todayCount, progress } = habitCounts(habit.id, habit.frequency);
                  return (
                    <li key={habit.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="text-sm">{habit.name}</span>
                      <button
                        type="button"
                        disabled={progress >= target && todayCount === 0}
                        onClick={() => todayLog.mutate({
                          habit_id: habit.id,
                          log_date: today,
                          count: progress >= target ? Math.max(0, todayCount - 1) : todayCount + 1,
                          notes: null,
                        })}
                        className={`rounded-lg border px-3 py-1.5 text-xs disabled:cursor-default ${progress >= target ? "border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]" : "text-muted-foreground hover:bg-accent"}`}
                      >
                        {progress >= target ? "Target met" : `Log ${progress}/${target} ${habit.frequency === "weekly" ? "this week" : "today"}`}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">Add a habit to start your daily check-in.</p>
            )}
            {todayLog.isError && (
              <p role="alert" className="mt-2 text-xs text-destructive">
                Could not log habit: {todayLog.error.message}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab("reviews")} className="rounded-lg border px-3 py-2 text-xs hover:bg-accent">
              {reviews.some((review) => review.review_date === today) ? "Edit today’s review" : "Write today’s review"}
            </button>
            <button type="button" onClick={() => setTab("commitments")} className="rounded-lg border px-3 py-2 text-xs hover:bg-accent">
              Review commitments
            </button>
          </div>
        </section>
      )}
      {tab === "reviews" && <ReviewsTab userId={userId} today={today} reviews={reviews} />}
      {tab === "habits" && <HabitsTab userId={userId} today={today} habits={habits} logs={habitLogs} last14Dates={last14Dates} />}
      {tab === "commitments" && <CommitmentsTab userId={userId} commitments={commitments} />}
    </div>
  );
}