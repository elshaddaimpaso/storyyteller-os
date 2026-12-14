"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getNote, deleteNote } from "@/lib/queries/knowledge";
import type { Note, Tag, Source } from "@/lib/schemas/knowledge";
import { Button } from "@/components/ui/button";
import { NoteFormDialog } from "../note-form-dialog";
import { TagsPanel } from "./tags-panel";
import { SourcesPanel } from "./sources-panel";

const collectionLabel: Record<Note["collection"], string> = {
  inbox: "Inbox",
  medicine: "Medicine",
  theology: "Theology",
  philosophy: "Philosophy",
  psychology: "Psychology",
  technology: "Technology",
  reflections: "Reflections",
};

export function NoteDetailClient({
  note: initialNote,
  tags: initialTags,
  sources: initialSources,
  allTags: initialAllTags,
}: {
  note: Note;
  tags: Tag[];
  sources: Source[];
  allTags: Tag[];
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [showEdit, setShowEdit] = useState(false);

  const { data } = useQuery({
    queryKey: ["note", initialNote.id],
    queryFn: () => getNote(initialNote.id),
    initialData: {
      note: initialNote,
      tags: initialTags,
      sources: initialSources,
      allTags: initialAllTags,
    },
  });

  const note = data.note ?? initialNote;
  const tags = data.tags;
  const sources = data.sources;
  const allTags = data.allTags;

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["note", initialNote.id] });

  const deleteMut = useMutation({
    mutationFn: () => deleteNote(initialNote.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      router.push("/knowledge");
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <Link
        href="/knowledge"
        className="text-xs text-muted-foreground underline-offset-2 hover:underline"
      >
        ← All notes
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{note.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border px-2 py-0.5 uppercase">
              {collectionLabel[note.collection]}
            </span>
            {note.is_pinned && <span>📌 Pinned</span>}
            <span>·</span>
            <span>Updated {new Date(note.updated_at).toLocaleString()}</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={() => setShowEdit(true)}>
            Edit
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm("Delete this note?")) deleteMut.mutate();
            }}
          >
            Delete
          </Button>
        </div>
      </div>

      <article className="prose-sm whitespace-pre-wrap rounded-lg border bg-card p-4 text-sm leading-relaxed">
        {note.content || (
          <span className="text-muted-foreground">This note is empty.</span>
        )}
      </article>

      <TagsPanel
        noteId={note.id}
        tags={tags}
        allTags={allTags}
        onChange={invalidate}
      />

      <SourcesPanel
        noteId={note.id}
        sources={sources}
        onChange={invalidate}
      />

      {showEdit && (
        <NoteFormDialog
          key={`edit-${note.id}`}
          userId={note.user_id}
          initial={{ ...note, _sync_status: "synced" }} // <--- FIX APPLIED HERE
          onClose={() => setShowEdit(false)}
        />
      )}
    </div>
  );
}