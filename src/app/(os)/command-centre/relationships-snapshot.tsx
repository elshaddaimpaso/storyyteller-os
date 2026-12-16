"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { setFollowUpStatus } from "@/lib/queries/relationships";
import type { FollowUp } from "@/lib/schemas/relationships";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";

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

  const todayMs = new Date(today + "T00:00:00").getTime();
  const isEmpty =
    initialFollowUps.length === 0 && importantDates.length === 0;

  return (
    <DashboardWidgetCard
      widgetId="relationships"
      variant="surface"
      className="flex flex-col p-3 md:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Relationships
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Open follow-ups and upcoming dates
          </p>
        </div>
        {initialFollowUps.length > 0 && (
          <PriorityBadge tone="info">
            {initialFollowUps.length} open
          </PriorityBadge>
        )}
      </div>

      {isEmpty ? (
        <EmptyState
          icon={Users}
          title="Nothing to follow up"
          hint="Track what you promised to check back on."
          action={
            <Link
              href="/relationships"
              className="text-xs font-medium text-accent-cyan underline-offset-2 hover:underline"
            >
              Open relationships →
            </Link>
          }
        />
      ) : (
        <>
          {initialFollowUps.length > 0 && (
            <div>
              <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
                Follow-ups
              </h3>
              <ul className="space-y-1.5">
                {initialFollowUps.map((f) => {
                  const dueMs = new Date(f.due_on + "T00:00:00").getTime();
                  const overdue = dueMs < todayMs;
                  const daysAway = Math.round((dueMs - todayMs) / 86400000);
                  return (
                    <li
                      key={f.id}
                      className="flex items-center gap-2.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={false}
                        onChange={(e) =>
                          toggleMut.mutate({
                            id: f.id,
                            done: e.target.checked,
                          })
                        }
                        className="size-4 accent-[var(--accent-green)]"
                        aria-label="Mark as done"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {f.title}
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[10.5px] tabular-nums ${
                          overdue
                            ? "text-accent-rose"
                            : "text-muted-foreground"
                        }`}
                      >
                        {overdue
                          ? `Overdue ${Math.abs(daysAway)}d`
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
            <div className={initialFollowUps.length > 0 ? "mt-4" : ""}>
              <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
                Upcoming dates
              </h3>
              <ul className="space-y-1.5 text-sm">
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
                    <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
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
            className="mt-4 inline-block text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Open relationships →
          </Link>
        </>
      )}
    </DashboardWidgetCard>
  );
}