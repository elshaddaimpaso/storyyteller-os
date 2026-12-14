"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  addTagToNote,
  removeTagFromNote,
} from "@/lib/queries/knowledge";
import type { Tag } from "@/lib/schemas/knowledge";
import { Button } from "@/components/ui/button";

export function TagsPanel({
  noteId,
  tags,
  allTags,
  onChange,
}: {
  noteId: string;
  tags: Tag[];
  allTags: Tag[];
  onChange: () => void;
}) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addMut = useMutation({
    mutationFn: (name: string) => addTagToNote(noteId, name),
    onSuccess: (r) => {
      if (r.error) return setError(r.error);
      setInput("");
      onChange();
    },
  });

  const removeMut = useMutation({
    mutationFn: (tagId: string) => removeTagFromNote(noteId, tagId),
    onSuccess: onChange,
  });

  const suggestions = allTags.filter(
    (t) =>
      !tags.some((cur) => cur.id === t.id) &&
      t.name.toLowerCase().includes(input.trim().toLowerCase()) &&
      input.trim().length > 0
  );

  function handleAdd(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    addMut.mutate(trimmed);
  }

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">Tags</h2>
      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-1">
        {tags.length === 0 && (
          <span className="text-xs text-muted-foreground">No tags yet.</span>
        )}
        {tags.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2 py-0.5 text-xs"
          >
            {t.name}
            <button
              onClick={() => removeMut.mutate(t.id)}
              className="text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${t.name}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="relative flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd(input);
            }
          }}
          placeholder="Add tag…"
          className="flex-1 rounded-md border bg-background px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-ring"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => handleAdd(input)}
          disabled={!input.trim() || addMut.isPending}
        >
          Add
        </Button>
        {suggestions.length > 0 && (
          <ul className="absolute left-0 top-full z-10 mt-1 w-56 divide-y rounded-md border bg-background shadow-lg">
            {suggestions.slice(0, 5).map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => {
                    handleAdd(s.name);
                  }}
                  className="w-full px-3 py-1.5 text-left text-xs hover:bg-accent"
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}