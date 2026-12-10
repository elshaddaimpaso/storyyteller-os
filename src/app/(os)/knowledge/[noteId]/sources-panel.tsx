"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addSource, deleteSource } from "@/lib/queries/knowledge";
import type { Source, SourceKind } from "@/lib/schemas/knowledge";
import { Button } from "@/components/ui/button";

const kinds: SourceKind[] = ["book", "article", "video", "website", "other"];

export function SourcesPanel({
  noteId,
  sources,
  onChange,
}: {
  noteId: string;
  sources: Source[];
  onChange: () => void;
}) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<SourceKind>("website");
  const [author, setAuthor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const addMut = useMutation({
    mutationFn: (input: Parameters<typeof addSource>[1]) =>
      addSource(noteId, input),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      setTitle("");
      setUrl("");
      setAuthor("");
      setKind("website");
      setShowForm(false);
      onChange();
    },
  });

  const delMut = useMutation({
    mutationFn: deleteSource,
    onSuccess: onChange,
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    addMut.mutate({
      title: title.trim(),
      url: url.trim() || null,
      kind,
      author: author.trim() || null,
    });
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Sources</h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Cancel" : "Add source"}
        </Button>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 rounded-md border bg-card p-3"
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Kind</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as SourceKind)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-xs"
              >
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {k.charAt(0).toUpperCase() + k.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">URL (optional)</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Author (optional)</label>
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <Button type="submit" size="sm" disabled={addMut.isPending}>
            {addMut.isPending ? "Saving…" : "Save source"}
          </Button>
        </form>
      )}

      {sources.length === 0 ? (
        <p className="text-xs text-muted-foreground">No sources yet.</p>
      ) : (
        <ul className="divide-y rounded-md border bg-card text-xs">
          {sources.map((s) => (
            <li key={s.id} className="flex items-start gap-2 p-2">
              <div className="min-w-0 flex-1">
                <div className="font-medium">{s.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-muted-foreground">
                  <span className="uppercase text-[10px]">{s.kind}</span>
                  {s.author && <span>· {s.author}</span>}
                  {s.url && (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate underline-offset-2 hover:underline"
                    >
                      {s.url}
                    </a>
                  )}
                </div>
              </div>
              <button
                onClick={() => delMut.mutate(s.id)}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Delete source"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}