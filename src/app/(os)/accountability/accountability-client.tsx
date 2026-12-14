"use client";

import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import { ReviewsTab } from "./reviews-tab";
import { HabitsTab } from "./habits-tab";
import { CommitmentsTab } from "./commitments-tab";

type Tab = "reviews" | "habits" | "commitments";

export function AccountabilityClient({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>("reviews");

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const reviews = useLiveQuery(() => db.daily_reviews.where("user_id").equals(userId).filter(r => r._sync_status !== "deleted").reverse().sortBy("review_date"), [userId], []);
  const habits = useLiveQuery(() => db.habits.where("user_id").equals(userId).filter(h => h._sync_status !== "deleted").toArray(), [userId], []);
  const habitLogs = useLiveQuery(() => db.habit_logs.where("user_id").equals(userId).filter(l => l._sync_status !== "deleted").toArray(), [userId], []);
  const commitments = useLiveQuery(() => db.commitments.where("user_id").equals(userId).filter(c => c._sync_status !== "deleted").toArray(), [userId], []);

  const today = new Date().toISOString().slice(0, 10);
  const last14Dates: string[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last14Dates.push(d.toISOString().slice(0, 10));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Accountability</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Reflection without punishment. Consistency over intensity.
        </p>
      </div>

      <div className="flex gap-1 border-b">
        {(["reviews", "habits", "commitments"] as Tab[]).map((t) => (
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

      {tab === "reviews" && <ReviewsTab userId={userId} today={today} reviews={reviews} />}
      {tab === "habits" && <HabitsTab userId={userId} today={today} habits={habits} logs={habitLogs} last14Dates={last14Dates} />}
      {tab === "commitments" && <CommitmentsTab userId={userId} commitments={commitments} />}
    </div>
  );
}