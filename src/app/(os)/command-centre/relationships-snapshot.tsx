"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { setFollowUpStatus } from "@/lib/queries/relationships";
import type { FollowUp } from "@/lib/schemas/relationships";

export type UpcomingImportantDate = {
  contact_id: string;
  contact_name: string;
  label: string | null;
  next_occurrence: string;
  days_until: number;
};

export function RelationshipsSnapshot({
  today,
  initialFollowUps,
  importantDates,
}: {
  today: string;
  initialFollowUps: FollowUp[];
  importantDates: UpcomingImportantDate[];
}) {
  const qc = useQueryClient();
  const router = useRouter();

  const toggleMut = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      setFollowUpStatus(id, done ? "done" : "open"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow-ups"] });
      router.refresh();
    },
  });

  if (initialFollowUps.length === 0 && importantDates.length === 0) {
    return (
      <section className="rounded-lg border bg-card p-4 md:col-span-2">
        <h2 className="text-sm font-semibold">Relationships</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          No follow-ups or upcoming dates.{" "}
          <Link
            href="/relationships"
            className="underline-offset-2 hover:underline"
          >
            Open relationships →
          </Link>
        </p>
      </section>
    );
  }

  const todayMs = new Date(today + "T00:00:00").getTime();

  return (
    <section className="rounded-lg border bg-card p-4 md:col-span-2">
      <h2 className="text-sm font-semibold">Relationships</h2>

      {initialFollowUps.length > 0 && (
        <div className="mt-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            Follow-ups
          </h3>
          <ul className="mt-1 space-y-1">
            {initialFollowUps.map((f) => {
              const dueMs = new Date(f.due_on + "T00:00:00").getTime();
              const overdue = dueMs < todayMs;
              const daysAway = Math.round((dueMs - todayMs) / 86400000);
              return (
                <li key={f.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={(e) =>
                      toggleMut.mutate({ id: f.id, done: e.target.checked })
                    }
                    className="size-4"
                    aria-label="Mark as done"
                  />
                  <span className="min-w-0 flex-1 truncate">{f.title}</span>
                  <span
                    className={`shrink-0 text-xs ${
                      overdue ? "text-destructive" : "text-muted-foreground"
                    }`}
                  >
                    {overdue
                      ? `Overdue by ${Math.abs(daysAway)}d`
                      : daysAway === 0
                      ? "Today"
                      : `In ${daysAway}d`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {importantDates.length > 0 && (
        <div className="mt-3">
          <h3 className="text-xs font-medium text-muted-foreground">
            Upcoming dates
          </h3>
          <ul className="mt-1 space-y-1 text-sm">
            {importantDates.map((d) => (
              <li
                key={`${d.contact_id}-${d.next_occurrence}`}
                className="flex items-center gap-2"
              >
                <span className="min-w-0 flex-1 truncate">
                  {d.contact_name}
                  {d.label && (
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · {d.label}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(
                    d.next_occurrence + "T00:00:00"
                  ).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                  {d.days_until === 0
                    ? " (today)"
                    : ` (in ${d.days_until}d)`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        href="/relationships"
        className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        Open relationships →
      </Link>
    </section>
  );
}