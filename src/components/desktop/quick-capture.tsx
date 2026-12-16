"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";
import { createTask } from "@/lib/local-db/task-repository";
import { createNote } from "@/lib/local-db/note-repository";
import { useShell } from "@/stores/shell";

type CaptureType = "task" | "reminder" | "idea";

export function QuickCapture({ userId }: { userId: string }) {
  const open = useShell((s) => s.captureOpen);
  const setOpen = useShell((s) => s.setCaptureOpen);
  const [type, setType] = useState<CaptureType>("task");
  const [text, setText] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  function close() {
    setOpen(false);
    setError(null);
    setSaved(false);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      if (type === "idea") {
        await createNote(userId, {
          title: trimmed.slice(0, 200),
          content: trimmed,
          collection: "inbox",
          is_pinned: false,
          topic_id: null,
          lecture_id: null,
        });
      } else {
        await createTask(userId, {
          title: trimmed.slice(0, 200),
          description: null,
          status: "todo",
          priority: type === "reminder" ? "medium" : "medium",
          due_at: dueAt ? new Date(dueAt).toISOString() : null,
          scheduled_start: null,
          scheduled_end: null,
          estimated_minutes: null,
          project_id: null,
          recurrence_rule: "none",
          recurrence_end_at: null,
        });
      }
      setText("");
      setDueAt("");
      setSaved(true);
      setTimeout(close, 650);
    } catch (captureError) {
      setError(
        captureError instanceof Error
          ? captureError.message
          : "Could not save the capture"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Quick capture">
      <form onSubmit={handleSubmit} className="space-y-3">
        {saved && (
          <p className="rounded-md border border-[var(--accent-green)]/30 bg-[var(--accent-green)]/10 px-3 py-2 text-xs text-[var(--accent-green)]">
            Captured and queued for processing.
          </p>
        )}
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="grid grid-cols-3 gap-1 rounded-lg border bg-muted/20 p-1">
          {([
            ["task", "Task"],
            ["reminder", "Reminder"],
            ["idea", "Idea / note"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              className={`rounded-md px-2 py-2 text-xs transition-colors ${
                type === value
                  ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "text-muted-foreground hover:bg-white/5"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          ref={inputRef}
          required
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={5}
          placeholder={
            type === "idea"
              ? "Capture an idea or piece of knowledge..."
              : type === "reminder"
                ? "What do you need to remember?"
                : "What needs to be done?"
          }
          className="w-full resize-none rounded-md border bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          onKeyDown={(event) => {
            if (
              (event.metaKey || event.ctrlKey) &&
              event.key === "Enter"
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {type === "reminder" && (
          <div>
            <label className="text-xs font-medium">Remind me</label>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(event) => setDueAt(event.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting || !text.trim()}>
            {submitting ? "Capturing…" : "Capture"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
