"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listBookmarks,
  deleteBookmark,
  setBookmarkMemorization,
} from "@/lib/queries/spiritual";
import type {
  ScriptureBookmark,
  MemorizationStatus,
} from "@/lib/schemas/spiritual";
import { Button } from "@/components/ui/button";
import { BookmarkFormDialog } from "./bookmark-form-dialog";

const memLabel: Record<MemorizationStatus, string> = {
  not_started: "Not started",
  learning: "Learning",
  memorized: "Memorized",
};

const memClass: Record<MemorizationStatus, string> = {
  not_started: "text-muted-foreground",
  learning: "text-orange-600",
  memorized: "text-green-600",
};

export function BookmarksTab({
  initialBookmarks,
}: {
  initialBookmarks: ScriptureBookmark[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<{
    open: boolean;
    editing: ScriptureBookmark | null;
  }>({ open: false, editing: null });

  const { data: bookmarks = initialBookmarks } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: listBookmarks,
    initialData: initialBookmarks,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["bookmarks"] });

  const memMut = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: MemorizationStatus;
    }) => setBookmarkMemorization(id, status),
    onSuccess: invalidate,
  });
  const deleteMut = useMutation({
    mutationFn: deleteBookmark,
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {bookmarks.length} bookmark{bookmarks.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setForm({ open: true, editing: null })}>
          New bookmark
        </Button>
      </div>

      {bookmarks.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          No Scripture bookmarks yet. Save a verse worth returning to.
        </p>
      ) : (
        <ul className="space-y-3">
          {bookmarks.map((b) => (
            <li key={b.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">
                    {b.reference}
                    {b.translation && (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        ({b.translation})
                      </span>
                    )}
                  </div>
                  <select
                    value={b.memorization_status}
                    onChange={(e) =>
                      memMut.mutate({
                        id: b.id,
                        status: e.target.value as MemorizationStatus,
                      })
                    }
                    className={`mt-1 bg-transparent text-xs ${memClass[b.memorization_status]}`}
                  >
                    {(Object.keys(memLabel) as MemorizationStatus[]).map(
                      (s) => (
                        <option key={s} value={s}>
                          {memLabel[s]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <button
                    onClick={() => setForm({ open: true, editing: b })}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete bookmark "${b.reference}"?`))
                        deleteMut.mutate(b.id);
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {b.scripture_text && (
                <blockquote className="mt-3 border-l-2 pl-3 text-sm italic text-muted-foreground">
                  {b.scripture_text}
                </blockquote>
              )}
              {b.interpretation && (
                <div className="mt-2 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Interpretation:{" "}
                  </span>
                  <span className="whitespace-pre-wrap">{b.interpretation}</span>
                </div>
              )}
              {b.questions && (
                <div className="mt-1 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Questions:{" "}
                  </span>
                  <span className="whitespace-pre-wrap">{b.questions}</span>
                </div>
              )}
              {b.conclusions && (
                <div className="mt-1 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Conclusions:{" "}
                  </span>
                  <span className="whitespace-pre-wrap">{b.conclusions}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {form.open && (
        <BookmarkFormDialog
          key={form.editing?.id ?? "new-bookmark"}
          initial={form.editing}
          onClose={() => setForm({ open: false, editing: null })}
        />
      )}
    </div>
  );
}