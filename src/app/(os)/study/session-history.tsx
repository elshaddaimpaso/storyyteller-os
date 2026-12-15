"use client";

import { StudySession } from "@/lib/schemas/study";
import { GlassCard } from "@/components/ui/glass-card";
import Link from "next/link";
import { useEffect } from "react";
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

  if (sessions.length === 0) return null;

  const courseById = new Map(courses.map((course) => [course.id, course]));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const visibleSessions = sessions.slice(0, 5);
  const selectedSession = sessions.find(
    (session) => session.id === selectedSessionId
  );
  if (
    selectedSession &&
    !visibleSessions.some((session) => session.id === selectedSession.id)
  ) {
    visibleSessions.push(selectedSession);
  }

  return (
    <GlassCard className="p-5">
      <h2 className="text-sm font-semibold tracking-tight mb-4">Recent Sessions</h2>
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
            <div className="text-right">
              <p className="font-mono text-xs">{s.duration_minutes} mins</p>
              <p className="text-[10px] text-muted-foreground">{new Date(s.start_time).toLocaleDateString()}</p>
            </div>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}