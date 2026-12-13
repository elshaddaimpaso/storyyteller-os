"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { listNotes } from "@/lib/queries/knowledge";
import type { Note, NoteCollection } from "@/lib/schemas/knowledge";
import { Button } from "@/components/ui/button";
import { NoteFormDialog } from "./note-form-dialog";

const collectionLabels: Record<NoteCollection, string> = {
  inbox: "Inbox",
  medicine: "Medicine",
  theology: "Theology",
  philosophy: "Philosophy",
  psychology: "Psychology",
  technology: "Technology",
  reflections: "Reflections",
};

const collectionOrder: (NoteCollection | "all")[] = [
  "all",
  "inbox",
  "medicine",
  "theology",
  "philosophy",
  "psychology",
  "technology",
  "reflections",
];

export function KnowledgeClient({ 
  initialNotes,
  isNew = false,
}: { 
  initialNotes: Note[];
  isNew?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<NoteCollection | null>(null);
  const [showCreate, setShowCreate] = useState(isNew);

  const { data: notes = initialNotes } = useQuery({
    queryKey: ["notes", { query, collection }],
    queryFn: () =>
      listNotes({
        query: query || undefined,
        collection,
      }),
    initialData:
      query === "" && collection === null ? initialNotes : undefined,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Knowledge</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {notes.length} note{notes.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>New note</Button>
      </div>

      <div className="space-y-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title or content…"
          className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex flex-wrap gap-1 text-xs">
          {collectionOrder.map((c) => (
            <button
              key={c}
              onClick={() => setCollection(c === "all" ? null : c)}
              className={`rounded-md border px-2 py-1 ${
                (c === "all" && collection === null) ||
                (c !== "all" && collection === c)
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50"
              }`}
            >
              {c === "all" ? "All" : collectionLabels[c]}
            </button>
          ))}
        </div>
      </div>

      {notes.length === 0 ? (
        <p className="rounded-md border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          {query || collection
            ? "No notes match your filters."
            : "No notes yet. Create your first one."}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {notes.map((n) => (
            <li key={n.id} className="p-3">
              <Link
                href={`/knowledge/${n.id}`}
                className="block space-y-1 hover:opacity-80"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{n.title}</span>
                  {n.is_pinned && (
                    <span className="text-xs text-muted-foreground">📌</span>
                  )}
                  <span className="ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
                    {collectionLabels[n.collection]}
                  </span>
                </div>
                {n.content && (
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {n.content.slice(0, 200)}
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground">
                  Updated {new Date(n.updated_at).toLocaleDateString()}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {showCreate && (
        <NoteFormDialog
          key="new-note"
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}