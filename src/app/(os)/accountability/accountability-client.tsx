"use client";

import { useState } from "react";
import type {
  DailyReview,
  Habit,
  HabitLog,
  Commitment,
} from "@/lib/schemas/accountability";
import { ReviewsTab } from "./reviews-tab";
import { HabitsTab } from "./habits-tab";
import { CommitmentsTab } from "./commitments-tab";

type Tab = "reviews" | "habits" | "commitments";

export function AccountabilityClient({
  today,
  initialReviews,
  initialHabits,
  initialHabitLogs,
  initialCommitments,
  last14Dates,
}: {
  today: string;
  initialReviews: DailyReview[];
  initialHabits: Habit[];
  initialHabitLogs: HabitLog[];
  initialCommitments: Commitment[];
  last14Dates: string[];
}) {
  const [tab, setTab] = useState<Tab>("reviews");

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Accountability</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Reflection without punishment. Consistency over intensity.
        </p>
      </div>

      <div className="flex gap-1 border-b">
        {(
          [
            ["reviews", "Reviews"],
            ["habits", "Habits"],
            ["commitments", "Commitments"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === key
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "reviews" && (
        <ReviewsTab today={today} initialReviews={initialReviews} />
      )}
      {tab === "habits" && (
        <HabitsTab
          today={today}
          initialHabits={initialHabits}
          initialHabitLogs={initialHabitLogs}
          last14Dates={last14Dates}
        />
      )}
      {tab === "commitments" && (
        <CommitmentsTab initialCommitments={initialCommitments} />
      )}
    </div>
  );
}