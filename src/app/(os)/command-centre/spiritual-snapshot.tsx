"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listPrayers, togglePrayerAnswered } from "@/lib/queries/spiritual";
import type { Prayer } from "@/lib/schemas/spiritual";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityBadge } from "@/components/ui/priority-badge";
import { DashboardWidgetCard } from "@/components/ui/dashboard-widget-card";

export function SpiritualSnapshot({
  initialPrayers,
  hasReflectionToday,
}: {
  initialPrayers: Prayer[];
  hasReflectionToday: boolean;
}) {
  const qc = useQueryClient();

  const { data: prayers = initialPrayers } = useQuery({
    queryKey: ["prayers"],
    queryFn: listPrayers,
    initialData: initialPrayers,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["prayers"] });
    qc.invalidateQueries({ queryKey: ["command-centre-prayers"] });
  };

  const toggleMut = useMutation({
    mutationFn: ({ id, answered }: { id: string; answered: boolean }) =>
      togglePrayerAnswered(id, answered),
    onSuccess: invalidate,
  });

  const active = prayers.filter((p) => !p.answered).slice(0, 3);

  return (
    <DashboardWidgetCard
      widgetId="spiritual"
      variant="surface"
      className="flex flex-col p-3 md:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Spiritual</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Active prayers and today&apos;s reflection
          </p>
        </div>
        <PriorityBadge tone={hasReflectionToday ? "success" : "default"}>
          {hasReflectionToday ? "Reflected" : "Pending"}
        </PriorityBadge>
      </div>

      {active.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No active prayers"
          hint="Record what you're bringing before God."
          action={
            <Link
              href="/spiritual"
              className="text-xs font-medium text-accent-purple underline-offset-2 hover:underline"
            >
              Add one →
            </Link>
          }
        />
      ) : (
        <ul className="space-y-1.5">
          {active.map((p) => (
            <li key={p.id} className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={false}
                onChange={() =>
                  toggleMut.mutate({ id: p.id, answered: true })
                }
                className="size-4 accent-[var(--accent-green)]"
                aria-label="Mark as answered"
              />
              <span className="min-w-0 flex-1 truncate">{p.title}</span>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/spiritual"
        className="mt-4 inline-block text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        Open spiritual →
      </Link>
    </DashboardWidgetCard>
  );
}