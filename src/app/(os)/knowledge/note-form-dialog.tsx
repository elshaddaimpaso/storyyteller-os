"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/local-db/db";
import { createNote, updateNote } from "@/lib/local-db/note-repository";
import type { LocalNote } from "@/lib/local-db/db";
import type { NoteCollection } from "@/lib/schemas/knowledge";
import { Modal } from "@/components/desktop/dialog";
import { Button } from "@/components/ui/button";
import {
  Bold,
  Code2,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";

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
  const [topicId, setTopicId] = useState(initial?.topic_id ?? "");
  const [lectureId, setLectureId] = useState(initial?.lecture_id ?? "");
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const academicOptions = useLiveQuery(
    async () => {
      const [topics, lectures, modules, courses] = await Promise.all([
        db.topics
          .where("user_id")
          .equals(userId)
          .filter((item) => item._sync_status !== "deleted" && !item.deleted_at)
          .toArray(),
        db.lectures
          .where("user_id")
          .equals(userId)
          .filter((item) => item._sync_status !== "deleted" && !item.deleted_at)
          .toArray(),
        db.modules
          .where("user_id")
          .equals(userId)
          .filter((item) => item._sync_status !== "deleted" && !item.deleted_at)
          .toArray(),
        db.courses
          .where("user_id")
          .equals(userId)
          .filter((item) => item._sync_status !== "deleted" && !item.deleted_at)
          .toArray(),
      ]);
      const modulesById = new Map(modules.map((module) => [module.id, module]));
      const coursesById = new Map(courses.map((course) => [course.id, course]));

      return {
        topics: topics.map((item) => {
          const courseModule = modulesById.get(item.module_id);
          const course = courseModule ? coursesById.get(courseModule.course_id) : undefined;
          return {
            id: item.id,
            label: [course?.title, courseModule?.title, item.title]
              .filter(Boolean)
              .join(" · "),
          };
        }),
        lectures: lectures.map((item) => ({
          id: item.id,
          label: [
            coursesById.get(item.course_id)?.title,
            item.title,
          ]
            .filter(Boolean)
            .join(" · "),
        })),
      };
    },
    [userId],
    {
      topics: [] as { id: string; label: string }[],
      lectures: [] as { id: string; label: string }[],
    }
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    
    const input = {
      title: title.trim(),
      content,
      collection,
      is_pinned: isPinned,
      topic_id: topicId || null,
      lecture_id: lectureId || null,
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

  function formatContent(format: "bold" | "italic" | "code" | "heading" | "bullet" | "numbered" | "quote") {
    const textarea = contentRef.current;
    if (!textarea) return;

    const { selectionStart, selectionEnd } = textarea;
    const selected = content.slice(selectionStart, selectionEnd);
    let nextContent: string;
    let nextStart: number;
    let nextEnd: number;

    if (format === "bold" || format === "italic" || format === "code") {
      const marker = format === "bold" ? "**" : format === "italic" ? "*" : "`";
      nextContent =
        content.slice(0, selectionStart) +
        marker +
        selected +
        marker +
        content.slice(selectionEnd);
      nextStart = selectionStart + marker.length;
      nextEnd = nextStart + selected.length;
    } else {
      const lineStart = content.lastIndexOf("\n", selectionStart - 1) + 1;
      const nextLineBreak = content.indexOf("\n", selectionEnd);
      const lineEnd = nextLineBreak === -1 ? content.length : nextLineBreak;
      const selectedLines = content.slice(lineStart, lineEnd);
      const prefix =
        format === "heading"
          ? "## "
          : format === "bullet"
            ? "- "
            : format === "numbered"
              ? "1. "
              : "> ";
      const formattedLines = selectedLines
        .split("\n")
        .map((line, index) =>
          format === "numbered" ? `${index + 1}. ${line}` : `${prefix}${line}`
        )
        .join("\n");
      nextContent =
        content.slice(0, lineStart) +
        formattedLines +
        content.slice(lineEnd);
      const prefixLength =
        format === "numbered"
          ? formattedLines.split("\n").reduce((length, line, index) => {
              const originalLength = selectedLines.split("\n")[index]?.length ?? 0;
              return length + line.length - originalLength;
            }, 0)
          : prefix.length * formattedLines.split("\n").length;
      nextStart = selectionStart + prefix.length;
      nextEnd = selectionEnd + prefixLength;
    }

    setContent(nextContent);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextStart, nextEnd);
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Edit note" : "New note"}
      size="wide"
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
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Related topic
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {topicId && !academicOptions.topics.some((item) => item.id === topicId) && (
                <option value={topicId}>Previously linked topic</option>
              )}
              {academicOptions.topics.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium">
            Related lecture
            <select
              value={lectureId}
              onChange={(e) => setLectureId(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {lectureId && !academicOptions.lectures.some((item) => item.id === lectureId) && (
                <option value={lectureId}>Previously linked lecture</option>
              )}
              {academicOptions.lectures.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="note-content" className="text-xs font-medium">
              Content
            </label>
            <span className="text-[11px] text-muted-foreground">
              Format with Markdown
            </span>
          </div>
          <div
            role="toolbar"
            aria-label="Note formatting"
            className="mb-2 flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1"
          >
            {([
              ["bold", "Bold", <Bold key="bold" className="size-4" />],
              ["italic", "Italic", <Italic key="italic" className="size-4" />],
              ["heading", "Heading", <Heading2 key="heading" className="size-4" />],
              ["bullet", "Bulleted list", <List key="bullet" className="size-4" />],
              ["numbered", "Numbered list", <ListOrdered key="numbered" className="size-4" />],
              ["quote", "Quote", <Quote key="quote" className="size-4" />],
              ["code", "Inline code", <Code2 key="code" className="size-4" />],
            ] as const).map(([format, label, icon]) => (
              <button
                key={format}
                type="button"
                title={label}
                aria-label={label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => formatContent(format)}
                className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {icon}
              </button>
            ))}
          </div>
          <textarea
            id="note-content"
            ref={contentRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={20}
            placeholder="Write freely..."
            className="w-full resize-y rounded-md border bg-background px-3 py-3 text-sm leading-7 outline-none focus:ring-2 focus:ring-ring"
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