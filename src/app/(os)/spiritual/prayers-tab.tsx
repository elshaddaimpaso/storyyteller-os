"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listPrayers,
  togglePrayerAnswered,
  deletePrayer,
} from "@/lib/queries/spiritual";
import type { Prayer, PrayerCategory } from "@/lib/schemas/spiritual";
import { Button } from "@/components/ui/button";
import { PrayerFormDialog } from "./prayer-form-dialog";

const categoryLabel: Record<PrayerCategory, string> = {
  praise: "Praise",
  thanksgiving: "Thanksgiving",
  confession: "Confession",
  supplication: "Supplication",
  intercession: "Intercession",
  other: "Other",
};

export function PrayersTab({
  initialPrayers,
}: {
  initialPrayers: Prayer[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: Prayer | null;
  }>({ open: false, editing: null });

  const { data: prayers = initialPrayers } = useQuery({
    queryKey: ["prayers"],
    queryFn: listPrayers,
    initialData: initialPrayers,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["prayers"] });

  const ansMut = useMutation({
    mutationFn: ({
      id,
      answered,
    }: {
      id: string;
      answered: boolean;
    }) => togglePrayerAnswered(id, answered),
    onSuccess: invalidate,
  });
  const deleteMut = useMutation({
    mutationFn: deletePrayer,
    onSuccess: invalidate,
  });

  const open = prayers.filter((p) => !p.answered);
  const closed = prayers.filter((p) => p.answered);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {open.length} active · {closed.length} answered
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New prayer
        </Button>
      </div>

      {prayers.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No prayers yet. Begin the practice of naming what you&apos;re bringing
          before God.
        </p>
      ) : (
        <>
          {open.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Active
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {open.map((p) => (
                  <PrayerRow
                    key={p.id}
                    prayer={p}
                    onToggle={() =>
                      ansMut.mutate({ id: p.id, answered: true })
                    }
                    onEdit={() => setForm({ open: true, editing: p })}
                    onDelete={() => {
                      if (confirm(`Delete prayer "${p.title}"?`))
                        deleteMut.mutate(p.id);
                    }}
                  />
                ))}
              </ul>
            </section>
          )}
          {closed.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Answered
              </h2>
              <ul className="divide-y rounded-lg border bg-card">
                {closed.map((p) => (
                  <PrayerRow
                    key={p.id}
                    prayer={p}
                    onToggle={() =>
                      ansMut.mutate({ id: p.id, answered: false })
                    }
                    onEdit={() => setForm({ open: true, editing: p })}
                    onDelete={() => {
                      if (confirm(`Delete prayer "${p.title}"?`))
                        deleteMut.mutate(p.id);
                    }}
                  />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {form.open && (
        <PrayerFormDialog
          key={form.editing?.id ?? "new-prayer"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}

function PrayerRow({
  prayer,
  onToggle,
  onEdit,
  onDelete,
}: {
  prayer: Prayer;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-start gap-3 p-3">
      <input
        type="checkbox"
        checked={prayer.answered}
        onChange={onToggle}
        className="mt-1 size-4"
        aria-label="Toggle answered"
      />
      <div className="min-w-0 flex-1">
        <div
          className={`text-sm font-medium ${
            prayer.answered ? "line-through text-muted-foreground" : ""
          }`}
        >
          {prayer.title}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {categoryLabel[prayer.category]}
          {prayer.answered_at && (
            <>
              {" "}
              · Answered {new Date(prayer.answered_at).toLocaleDateString()}
            </>
          )}
        </div>
        {prayer.body && (
          <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs">
            {prayer.body}
          </p>
        )}
        {prayer.answered_note && (
          <p className="mt-1 text-xs italic text-muted-foreground">
            Note: {prayer.answered_note}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-2 text-xs">
        <button
          onClick={onEdit}
          className="text-muted-foreground hover:text-foreground"
        >
          Edit
        </button>
        <button
          onClick={onDelete}
          className="text-muted-foreground hover:text-destructive"
        >
          Delete
        </button>
      </div>
    </li>
  );
}