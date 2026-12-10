"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listReflections,
  deleteReflection,
} from "@/lib/queries/spiritual";
import type { SpiritualReflection } from "@/lib/schemas/spiritual";
import { Button } from "@/components/ui/button";
import { ReflectionFormDialog } from "./reflection-form-dialog";

export function ReflectionsTab({
  today,
  initialReflections,
}: {
  today: string;
  initialReflections: SpiritualReflection[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: SpiritualReflection | null;
    defaultDate: string;
  }>({ open: false, editing: null, defaultDate: today });

  const { data: reflections = initialReflections } = useQuery({
    queryKey: ["spiritual-reflections"],
    queryFn: listReflections,
    initialData: initialReflections,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["spiritual-reflections"] });

  const deleteMut = useMutation({
    mutationFn: deleteReflection,
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {reflections.length} reflection
          {reflections.length === 1 ? "" : "s"}
        </p>
        <Button
          onClick={() =>
            setForm({ open: true, editing: null, defaultDate: today })
          }
        >
          New reflection
        </Button>
      </div>

      {reflections.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No reflections yet. Write what you&apos;re noticing in your spiritual
          life.
        </p>
      ) : (
        <ul className="space-y-3">
          {reflections.map((r) => (
            <li key={r.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{r.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>
                      {new Date(
                        r.reflection_date + "T00:00:00"
                      ).toLocaleDateString(undefined, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    {r.scripture_reference && (
                      <>
                        <span>·</span>
                        <span className="italic">{r.scripture_reference}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button
                    onClick={() =>
                      setForm({
                        open: true,
                        editing: r,
                        defaultDate: r.reflection_date,
                      })
                    }
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete "${r.title}"?`))
                        deleteMut.mutate(r.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {r.content && (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                  {r.content}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {form.open && (
        <ReflectionFormDialog
          key={form.editing?.id ?? `new-${form.defaultDate}`}
          initial={form.editing}
          defaultDate={form.defaultDate}
          onClose={() =>
            setForm({ open: false, editing: null, defaultDate: today })
          }
        />
      )}
    </div>
  );
}