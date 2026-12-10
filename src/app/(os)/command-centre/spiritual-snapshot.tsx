"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listPrayers, togglePrayerAnswered } from "@/lib/queries/spiritual";
import type { Prayer } from "@/lib/schemas/spiritual";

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
    <section className="rounded-lg border bg-card p-4 md:col-span-2">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Spiritual</h2>
        <span className="text-xs text-muted-foreground">
          {hasReflectionToday ? "Reflected today ✓" : "No reflection today"}
        </span>
      </div>

      {active.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No active prayers.{" "}
          <Link
            href="/spiritual"
            className="underline-offset-2 hover:underline"
          >
            Add one →
          </Link>
        </p>
      ) : (
        <ul className="space-y-1">
          {active.map((p) => (
            <li key={p.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={false}
                onChange={() =>
                  toggleMut.mutate({ id: p.id, answered: true })
                }
                className="size-4"
                aria-label="Mark as answered"
              />
              <span>{p.title}</span>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/spiritual"
        className="mt-3 inline-block text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        Open spiritual →
      </Link>
    </section>
  );
}