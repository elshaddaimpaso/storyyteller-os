"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createNote, updateNote } from "@/lib/local-db/note-repository";
import type { LocalNote } from "@/lib/local-db/db";
import type { NoteCollection } from "@/lib/schemas/knowledge";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";

const collections: NoteCollection[] = [
  "inbox",
  "medicine",
  "theology",
  "philosophy",
  "psychology",
  "technology",
  "reflections",
];

export function NoteFormDialog({
  userId,
  onClose,
  initial,
}: {
  userId: string;
  onClose: () => void;
  initial: LocalNote | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [collection, setCollection] = useState<NoteCollection>(
    initial?.collection ?? "inbox"
  );
  const [isPinned, setIsPinned] = useState(initial?.is_pinned ?? false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    const input = {
      title: title.trim(),
      content,
      collection,
      is_pinned: isPinned,
    };

    try {
      if (initial) {
        await updateNote(userId, initial.id, input);
        onClose();
      } else {
        const newNote = await createNote(userId, input);
        onClose();
        router.push(`/knowledge/view?id=${encodeURIComponent(newNote.id)}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save note");
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit note" : "New note"}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div>
          <label className="text-xs font-medium">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium">Collection</label>
            <select
              value={collection}
              onChange={(e) => setCollection(e.target.value as NoteCollection)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              {collections.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-end gap-2 pb-2 text-xs">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
            />
            Pin to top
          </label>
        </div>
        <div>
          <label className="text-xs font-medium">Content</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={14}
            placeholder="Write freely..."
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}