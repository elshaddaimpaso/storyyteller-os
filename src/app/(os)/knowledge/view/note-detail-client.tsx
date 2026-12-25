"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/local-db/db";
import { deleteNote } from "@/lib/local-db/note-repository";
import { getNote } from "@/lib/queries/knowledge";
import { Button } from "@/components/ui/button";
import { NoteFormDialog } from "../note-form-dialog";
import { TagsPanel } from "./tags-panel";
import { SourcesPanel } from "./sources-panel";
import { Modal } from "@/components/desktop/dialog";
import { createFlashcard } from "@/lib/local-db/flashcard-repository";
import { createTask } from "@/lib/local-db/task-repository";
import { NoteContent } from "./note-content";

export function NoteDetailClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const noteId = searchParams.get("id");
  const qc = useQueryClient();
  const [showEdit, setShowEdit] = useState(false);
  const [showFlashcard, setShowFlashcard] = useState(false);
  const [flashcardFront, setFlashcardFront] = useState("");
  const [flashcardBack, setFlashcardBack] = useState("");
  const [flashcardError, setFlashcardError] = useState<string | null>(null);
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);

  // 1. Get note from Dexie
  const note = useLiveQuery(() => noteId ? db.notes.get(noteId) : undefined, [noteId]);
  const allNotes = useLiveQuery(
    () => note?.user_id
      ? db.notes.where("user_id").equals(note.user_id).filter((item) => item._sync_status !== "deleted").toArray()
      : [],
    [note?.user_id],
    []
  );

  // 2. Get tags/sources from Supabase (since they aren't in Dexie yet)
  const { data: cloudData } = useQuery({
    queryKey: ["note-relations", noteId],
    queryFn: () => getNote(noteId!),
    enabled: !!noteId,
  });

  if (!noteId) return <div className="p-10 text-center">No note ID provided.</div>;
  if (!note) return <div className="p-10 text-center">Loading note...</div>;

  const tags = cloudData?.tags ?? [];
  const sources = cloudData?.sources ?? [];
  const allTags = cloudData?.allTags ?? [];
  const outgoingTitles = Array.from(
    note.content.matchAll(/\[\[([^\]]+)\]\]/g),
    (match) => match[1].trim()
  );
  const outgoingNotes = outgoingTitles
    .map((title) => allNotes.find((item) => item.id !== note.id && item.title.toLowerCase() === title.toLowerCase()))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const noteLinks = new Map(
    allNotes.map((item) => [item.title.toLowerCase(), { id: item.id, title: item.title }])
  );
  const incomingNotes = allNotes.filter(
    (item) =>
      item.id !== note.id &&
      item.content.toLowerCase().includes(`[[${note.title.toLowerCase()}]]`)
  );

  // Now it's safe to define this because `note` is guaranteed to be defined
  const handleDelete = async () => {
    if (confirm("Delete this note?")) {
      await deleteNote(note.user_id, noteId);
      qc.invalidateQueries({ queryKey: ["notes"] });
      router.push("/knowledge");
    }
  };

  const collectionLabels: Record<string, string> = {
    inbox: "Inbox", medicine: "Medicine", theology: "Theology", philosophy: "Philosophy",
    psychology: "Psychology", technology: "Technology", reflections: "Reflections",
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-10">
      <Link href="/knowledge" className="text-xs text-muted-foreground hover:underline">← All notes</Link>
      
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{note.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full border px-2 py-0.5 uppercase">{collectionLabels[note.collection]}</span>
            {note.is_pinned && <span>📌 Pinned</span>}
            <span>·</span>
            <span>Updated {new Date(note.updated_at).toLocaleString()}</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            disabled={creatingTask}
            onClick={() => {
              void (async () => {
                setCreatingTask(true);
                setTaskMessage(null);
                try {
                  await createTask(note.user_id, {
                    title: note.title,
                    description: note.content.slice(0, 5000) || null,
                    status: "todo",
                    priority: "medium",
                    due_at: null,
                    scheduled_start: null,
                    scheduled_end: null,
                    estimated_minutes: null,
                    project_id: null,
                    recurrence_rule: "none",
                    recurrence_end_at: null,
                  });
                  setTaskMessage("Task created from this note.");
                } catch (error) {
                  setTaskMessage(error instanceof Error ? error.message : "Could not create task.");
                } finally {
                  setCreatingTask(false);
                }
              })();
            }}
          >
            {creatingTask ? "Creating..." : "Create task"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setFlashcardFront(note.title);
              setFlashcardBack(note.content);
              setFlashcardError(null);
              setShowFlashcard(true);
            }}
          >
            Flashcard
          </Button>
          <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
          <Button variant="outline" onClick={handleDelete}>Delete</Button>
        </div>
        {taskMessage && (
          <p role="status" className="rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground">
            {taskMessage}
          </p>
        )}
      </div>

      <article className="min-h-72 rounded-2xl border bg-card p-5 text-sm leading-7 sm:p-8">
        {note.content ? (
          <NoteContent content={note.content} noteLinks={noteLinks} />
        ) : (
          <span className="text-muted-foreground">This note is empty.</span>
        )}
      </article>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Links from this note</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">Write [[note title]] in your note to connect it.</p>
          {outgoingNotes.length ? (
            <ul className="mt-3 space-y-2">
              {outgoingNotes.map((linkedNote) => (
                <li key={linkedNote.id}>
                  <Link href={`/knowledge/view?id=${encodeURIComponent(linkedNote.id)}`} className="text-sm hover:text-primary hover:underline">
                    {linkedNote.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">No linked notes yet.</p>
          )}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="text-sm font-semibold">Backlinks</h2>
          {incomingNotes.length ? (
            <ul className="mt-3 space-y-2">
              {incomingNotes.map((linkedNote) => (
                <li key={linkedNote.id}>
                  <Link href={`/knowledge/view?id=${encodeURIComponent(linkedNote.id)}`} className="text-sm hover:text-primary hover:underline">
                    {linkedNote.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">No other notes link here yet.</p>
          )}
        </div>
      </section>

      {(note.topic_id || note.lecture_id) && (
        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">Related learning</h2>
          {!cloudData ? (
            <p className="text-xs text-muted-foreground">Loading linked items…</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {note.topic_id && (
                <li>
                  <span className="mr-2 text-xs text-muted-foreground">Topic</span>
                  {cloudData.academicLinks.topic ? (
                    <Link
                      href={
                        cloudData.academicLinks.topic.courseId
                          ? `/academic/view?id=${encodeURIComponent(cloudData.academicLinks.topic.courseId)}`
                          : "/academic"
                      }
                      className="hover:underline"
                    >
                      {cloudData.academicLinks.topic.title}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">Unavailable</span>
                  )}
                </li>
              )}
              {note.lecture_id && (
                <li>
                  <span className="mr-2 text-xs text-muted-foreground">Lecture</span>
                  {cloudData.academicLinks.lecture ? (
                    <Link
                      href={`/academic/view?id=${encodeURIComponent(cloudData.academicLinks.lecture.courseId)}`}
                      className="hover:underline"
                    >
                      {cloudData.academicLinks.lecture.title}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">Unavailable</span>
                  )}
                </li>
              )}
            </ul>
          )}
        </section>
      )}

      {cloudData && (
        <>
          <TagsPanel noteId={note.id} tags={tags} allTags={allTags} onChange={() => qc.invalidateQueries({ queryKey: ["note-relations", noteId] })} />
          <SourcesPanel noteId={note.id} sources={sources} onChange={() => qc.invalidateQueries({ queryKey: ["note-relations", noteId] })} />
        </>
      )}

      <Modal
        open={showFlashcard}
        onClose={() => setShowFlashcard(false)}
        title="Create flashcard"
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void (async () => {
              setFlashcardError(null);
              try {
                await createFlashcard(note.user_id, {
                  front: flashcardFront,
                  back: flashcardBack,
                  noteId: note.id,
                });
                setShowFlashcard(false);
              } catch (error) {
                setFlashcardError(
                  error instanceof Error ? error.message : "Could not create flashcard"
                );
              }
            })();
          }}
        >
          {flashcardError && (
            <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {flashcardError}
            </p>
          )}
          <div>
            <label className="text-xs font-medium">Question</label>
            <textarea
              required
              value={flashcardFront}
              onChange={(event) => setFlashcardFront(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Answer</label>
            <textarea
              required
              value={flashcardBack}
              onChange={(event) => setFlashcardBack(event.target.value)}
              rows={6}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowFlashcard(false)}>
              Cancel
            </Button>
            <Button type="submit">Create card</Button>
          </div>
        </form>
      </Modal>

      {showEdit && (
        <NoteFormDialog
          key={`edit-${note.id}`}
          userId={note.user_id}
          initial={{ ...note, _sync_status: "synced" }}
          onClose={() => setShowEdit(false)}
        />
      )}
    </div>
  );
}