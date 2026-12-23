"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type { NoteCollection } from "@/lib/schemas/knowledge";
import { Button } from "@/components/ui/button";
import { NoteFormDialog } from "./note-form-dialog";
import { LayoutGrid, List, Plus, Search } from "lucide-react";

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

const noteCardColors: Record<NoteCollection, string> = {
  inbox: "bg-sky-50 dark:bg-sky-950/35",
  medicine: "bg-emerald-50 dark:bg-emerald-950/35",
  theology: "bg-violet-50 dark:bg-violet-950/35",
  philosophy: "bg-amber-50 dark:bg-amber-950/35",
  psychology: "bg-pink-50 dark:bg-pink-950/35",
  technology: "bg-blue-50 dark:bg-blue-950/35",
  reflections: "bg-orange-50 dark:bg-orange-950/35",
};

export function KnowledgeClient({ 
  userId,
  isNew = false,
}: { 
  userId: string;
  isNew?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<NoteCollection | null>(null);
  const [showCreate, setShowCreate] = useState(isNew);
  const [view, setView] = useState<"grid" | "list">("grid");

  useEffect(() => {
    syncNow(userId).catch(console.error);
  }, [userId]);

  const notes = useLiveQuery(
    () => db.notes.where("user_id").equals(userId).filter(n => n._sync_status !== "deleted").toArray(),
    [userId],
    []
  );

  const filtered = notes
    .filter(n => collection === null || n.collection === collection)
    .filter(n => {
      if (!query) return true;
      const q = query.toLowerCase();
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (a.is_pinned && !b.is_pinned) return -1;
      if (!a.is_pinned && b.is_pinned) return 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-7 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Your library
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Knowledge</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "note" : "notes"} to explore
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus data-icon="inline-start" />
          New note
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border bg-card/70 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <label className="relative block w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search notes"
            className="w-full rounded-xl border bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 text-xs">
          {collectionOrder.map((c) => (
            <button
              key={c}
              onClick={() => setCollection(c === "all" ? null : c)}
              className={`rounded-full border px-3 py-1.5 transition-colors ${
                (c === "all" && collection === null) ||
                (c !== "all" && collection === c)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {c === "all" ? "All" : collectionLabels[c]}
            </button>
          ))}
          </div>
          <div className="hidden shrink-0 items-center rounded-lg border p-0.5 sm:flex">
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
              className={`rounded-md p-1.5 ${view === "grid" ? "bg-accent text-foreground" : "text-muted-foreground"}`}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`rounded-md p-1.5 ${view === "list" ? "bg-accent text-foreground" : "text-muted-foreground"}`}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card/50 px-6 py-16 text-center">
          <p className="text-base font-medium">
            {query || collection ? "No notes match your filters" : "Your library is ready"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {query || collection ? "Try another search or collection." : "Create your first note to get started."}
          </p>
          {!query && !collection && (
            <Button className="mt-4" onClick={() => setShowCreate(true)}>
              <Plus data-icon="inline-start" />
              Create a note
            </Button>
          )}
        </div>
      ) : (
        <ul className={view === "grid"
          ? "grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          : "divide-y overflow-hidden rounded-2xl border bg-card"
        }>
          {filtered.map((n) => (
            <li
              key={n.id}
              className={view === "grid"
                ? `group overflow-hidden rounded-2xl border transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg ${noteCardColors[n.collection]}`
                : "p-4 transition-colors hover:bg-accent/40"
              }
            >
              <Link
                href={`/knowledge/view?id=${n.id}`}
                className={view === "grid" ? "flex min-h-52 flex-col p-5" : "block space-y-1"}
              >
                <div className="flex items-start gap-2">
                  <h2 className="min-w-0 flex-1 text-base font-semibold leading-snug group-hover:text-primary">
                    {n.title}
                  </h2>
                  {n.is_pinned && <span className="text-xs" aria-label="Pinned">📌</span>}
                </div>
                {n.content && (
                  <p className={`mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground ${view === "grid" ? "line-clamp-5" : "line-clamp-2"}`}>
                    {n.content.replace(/[#*_`>-]/g, "").slice(0, 400)}
                  </p>
                )}
                <div className={`mt-auto flex items-center justify-between gap-2 text-xs text-muted-foreground ${view === "grid" ? "pt-5" : ""}`}>
                  <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-accent-foreground">
                    {collectionLabels[n.collection]}
                  </span>
                  <span>{new Date(n.updated_at).toLocaleDateString()}</span>
                  {n._sync_status === "pending" && (
                    <span className="text-[10px] text-accent-amber">Syncing...</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {showCreate && (
        <NoteFormDialog
          key="new-note"
          userId={userId}
          initial={null}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}