"use client";

import { StudySession } from "@/lib/schemas/study";
import { GlassCard } from "@/components/ui/glass-card";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Filter, Pencil, Trash2 } from "lucide-react";
import { db, type LocalStudySession } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/desktop/dialog";
import type {
  StudyCourseOption,
  StudyTopicOption,
} from "@/lib/queries/study";

export function SessionHistory({
  sessions,
  courses,
  topics,
  selectedSessionId,
}: {
  sessions: StudySession[];
  courses: StudyCourseOption[];
  topics: StudyTopicOption[];
  selectedSessionId?: string;
}) {
  const [courseFilter, setCourseFilter] = useState("all");
  const [period, setPeriod] = useState("7");
  const [editing, setEditing] = useState<StudySession | null>(null);
  const [durationDraft, setDurationDraft] = useState("");
  const [notesDraft, setNotesDraft] = useState("");

  useEffect(() => {
    if (!selectedSessionId) return;
    const frame = window.requestAnimationFrame(() => {
      const sessionElement = document.getElementById(
        `study-session-${selectedSessionId}`
      );
      sessionElement?.scrollIntoView({ behavior: "smooth", block: "center" });
      sessionElement?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedSessionId, sessions.length]);
  const filteredSessions = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(period));
    return sessions.filter((session) => {
      if (new Date(session.start_time) < cutoff) return false;
      if (courseFilter === "all") return true;
      return session.course_id === courseFilter;
    });
  }, [sessions, courseFilter, period]);

  if (sessions.length === 0) return null;

  const courseById = new Map(courses.map((course) => [course.id, course]));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));

  const visibleSessions = filteredSessions.slice(0, 8);
  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId
  );
  if (
    selectedSession &&
    !visibleSessions.some((session) => session.id === selectedSession.id)
  ) {
    visibleSessions.push(selectedSession);
  }

  const dailyMinutes = new Map<string, number>();
  for (const session of filteredSessions) {
    const key = new Date(session.start_time).toISOString().slice(0, 10);
    dailyMinutes.set(key, (dailyMinutes.get(key) ?? 0) + session.duration_minutes);
  }
  const chartDays = Array.from({ length: Number(period) }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (Number(period) - 1 - index));
    const key = date.toISOString().slice(0, 10);
    return { key, minutes: dailyMinutes.get(key) ?? 0, label: date.toLocaleDateString([], { weekday: "narrow" }) };
  });
  const maxMinutes = Math.max(60, ...chartDays.map((day) => day.minutes));

  const openEdit = (session: StudySession) => {
    setEditing(session);
    setDurationDraft(String(session.duration_minutes));
    setNotesDraft(session.notes ?? "");
  };

  const saveEdit = async () => {
    if (!editing) return;
    const duration = Number(durationDraft);
    if (!Number.isInteger(duration) || duration < 1) return;
    const existing = await db.study_sessions.get(editing.id);
    const updated: LocalStudySession = existing
      ? {
          ...existing,
          duration_minutes: duration,
          notes: notesDraft.trim() || null,
          updated_at: new Date().toISOString(),
          _sync_status: "pending",
        }
      : {
          ...editing,
          duration_minutes: duration,
          notes: notesDraft.trim() || null,
          updated_at: new Date().toISOString(),
          _sync_status: "pending",
        };
    await db.transaction("rw", db.study_sessions, db.sync_queue, async () => {
      await db.study_sessions.put(updated);
      await db.sync_queue.add({
        type: "UPDATE",
        table: "study_sessions",
        payload: updated,
        timestamp: Date.now(),
        status: "pending",
        attempts: 0,
        uploaded_version: updated.updated_at,
      });
    });
    syncNow(editing.user_id).catch(console.error);
    setEditing(null);
  };

  const deleteSession = async (session: StudySession) => {
    const existing = await db.study_sessions.get(session.id);
    if (existing?._sync_status === "deleted") return;
    await db.transaction("rw", db.study_sessions, db.sync_queue, async () => {
      await db.study_sessions.delete(session.id);
      await db.sync_queue.add({
        type: "DELETE",
        table: "study_sessions",
        payload: { id: session.id },
        timestamp: Date.now(),
        status: "pending",
        attempts: 0,
      });
    });
    syncNow(session.user_id).catch(console.error);
  };

  return (
    <GlassCard className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight">Recent Sessions</h2>
        <div className="flex items-center gap-2">
          <Filter className="size-3.5 text-muted-foreground" />
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="rounded-lg border border-white/10 bg-background px-2 py-1 text-xs"
            aria-label="Study history period"
          >
            <option value="7">7 days</option>
            <option value="30">30 days</option>
          </select>
          <select
            value={courseFilter}
            onChange={(event) => setCourseFilter(event.target.value)}
            className="max-w-36 rounded-lg border border-white/10 bg-background px-2 py-1 text-xs"
            aria-label="Filter study history by course"
          >
            <option value="all">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mb-4 flex h-20 items-end gap-2 rounded-xl border border-white/5 bg-black/10 p-3" aria-label="Study minutes chart">
        {chartDays.map((day) => (
          <div key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span
              className="w-full max-w-8 rounded-t-md bg-[var(--accent-primary)]/70"
              style={{ height: `${Math.max(day.minutes ? 8 : 2, (day.minutes / maxMinutes) * 56)}px` }}
              title={`${day.minutes} minutes`}
            />
            <span className="text-[9px] text-muted-foreground">{day.label}</span>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-white/5">
        {visibleSessions.map(s => (
          <li
            key={s.id}
            id={`study-session-${s.id}`}
            tabIndex={-1}
            className="flex justify-between items-center py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <div>
              <p className="font-medium">
                {s.course_id && courseById.has(s.course_id) ? (
                  <Link
                    href={`/academic/view?id=${encodeURIComponent(s.course_id)}`}
                    className="hover:underline"
                  >
                    {courseById.get(s.course_id)?.title}
                  </Link>
                ) : (
                  s.subject
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {s.topic_id
                  ? topicById.get(s.topic_id)?.title ?? s.topic ?? "Linked topic"
                  : s.topic || "General"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="font-mono text-xs">{s.duration_minutes} mins</p>
                <p className="text-[10px] text-muted-foreground">{new Date(s.start_time).toLocaleDateString()}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label={`Edit ${s.subject} session`}
                onClick={() => openEdit(s)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-destructive"
                aria-label={`Delete ${s.subject} session`}
                onClick={() => void deleteSession(s)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit study session"
      >
        <div className="space-y-4">
          <label className="block text-xs font-medium">
            Duration (minutes)
            <input
              type="number"
              min={1}
              value={durationDraft}
              onChange={(event) => setDurationDraft(event.target.value)}
              className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-medium">
            Session notes
            <textarea
              rows={5}
              value={notesDraft}
              onChange={(event) => setNotesDraft(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" onClick={() => void saveEdit()}>Save changes</Button>
          </div>
        </div>
      </Modal>
    </GlassCard>
  );
}