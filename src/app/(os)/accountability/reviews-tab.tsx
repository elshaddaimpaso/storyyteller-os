"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type LocalReview } from "@/lib/local-db/db";
import { Button } from "@/components/ui/button";
import { ReviewFormDialog } from "./review-form-dialog";

export function ReviewsTab({
  userId,
  today,
  reviews,
}: {
  userId: string;
  today: string;
  reviews: LocalReview[];
}) {
  const [form, setForm] = useState<{
    open: boolean;
    editing: LocalReview | null;
    defaultDate: string;
    draft: {
      wentWell: string;
      wentPoorly: string;
      tomorrowPriorities: string;
      freeReflection: string;
    } | null;
  }>({ open: false, editing: null, defaultDate: today, draft: null });
  const tasks = useLiveQuery(
    () =>
      db.tasks
        .where("user_id")
        .equals(userId)
        .filter((task) => task._sync_status !== "deleted")
        .toArray(),
    [userId],
    []
  );
  const studySessions = useLiveQuery(
    () =>
      db.study_sessions
        .where("user_id")
        .equals(userId)
        .filter((session) => session.status === "completed")
        .toArray(),
    [userId],
    []
  );

  const todayReview = reviews.find((r) => r.review_date === today);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {reviews.length} review{reviews.length === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const weekAgo = new Date();
              weekAgo.setDate(weekAgo.getDate() - 7);
              const recentTasks = tasks.filter(
                (task) =>
                  task.completed_at &&
                  new Date(task.completed_at).getTime() >= weekAgo.getTime()
              );
              const recentSessions = studySessions.filter(
                (session) =>
                  new Date(session.start_time).getTime() >= weekAgo.getTime()
              );
              const studyMinutes = recentSessions.reduce(
                (total, session) => total + session.duration_minutes,
                0
              );
              setForm({
                open: true,
                editing: todayReview ?? null,
                defaultDate: today,
                draft: {
                  wentWell: [
                    recentTasks.length
                      ? `Completed ${recentTasks.length} tasks.`
                      : "No completed tasks were recorded this week.",
                    recentSessions.length
                      ? `Completed ${recentSessions.length} study sessions (${studyMinutes} minutes).`
                      : "No completed study sessions were recorded this week.",
                  ].join("\n"),
                  wentPoorly: "",
                  tomorrowPriorities: tasks
                    .filter((task) => task.status !== "done" && task.status !== "archived")
                    .slice(0, 5)
                    .map((task) => task.title)
                    .join("\n"),
                  freeReflection: "",
                },
              });
            }}
          >
            Draft weekly review
          </Button>
          <Button
            onClick={() => setForm({ open: true, editing: todayReview ?? null, defaultDate: today, draft: null })}
          >
            {todayReview ? "Edit today's review" : "Record today's review"}
          </Button>
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No reviews yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">
                    {new Date(r.review_date + "T00:00:00").toLocaleDateString(undefined, {
                      weekday: "long", month: "long", day: "numeric", year: "numeric",
                    })}
                  </div>
                  {(r.mood != null || r.energy != null) && (
                    <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                      {r.mood != null && <span>Mood {r.mood}/5</span>}
                      {r.energy != null && <span>Energy {r.energy}/5</span>}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button onClick={() => setForm({ open: true, editing: r, defaultDate: r.review_date, draft: null })} className="text-muted-foreground hover:text-foreground">Edit</button>
                </div>
              </div>
              {r.went_well && (
                <div className="mt-2 text-xs">
                  <span className="font-medium text-muted-foreground">Went well: </span>
                  <span className="whitespace-pre-wrap">{r.went_well}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {form.open && (
        <ReviewFormDialog
          key={form.editing?.id ?? `new-${form.defaultDate}`}
          userId={userId}
          initial={form.editing}
          defaultDate={form.defaultDate}
          draft={form.draft}
          onClose={() => setForm({ open: false, editing: null, defaultDate: today, draft: null })}
        />
      )}
    </div>
  );
}