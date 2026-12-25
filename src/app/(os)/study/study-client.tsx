"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getStudySessionById,
  listRecentSessions,
  listStudyGoals,
  type StudyCourseOption,
  type StudyTopicOption,
} from "@/lib/queries/study";
import type { StudySession, StudyGoal } from "@/lib/schemas/study";
import { StudyTimer } from "./study-timer";
import { GlassCard } from "@/components/ui/glass-card";
import { StudyGoalsPanel } from "./study-goals-panel";
import { SessionHistory } from "./session-history";
import { FlashcardReviewPanel } from "./flashcard-review-panel";

export function StudyClient({
  userId,
  initialSessions,
  initialGoals,
  courses,
  topics,
  selectedSessionId,
  initialCourseId,
  initialTopicId,
}: {
  userId: string;
  initialSessions: StudySession[];
  initialGoals: StudyGoal[];
  courses: StudyCourseOption[];
  topics: StudyTopicOption[];
  selectedSessionId?: string;
  initialCourseId?: string;
  initialTopicId?: string;
}) {
  const { data: sessions = initialSessions } = useQuery({
    queryKey: ["study-sessions", selectedSessionId ?? null],
    queryFn: async () => {
      const recentSessions = await listRecentSessions(50);
      if (!selectedSessionId) return recentSessions;
      const selectedSession = await getStudySessionById(selectedSessionId);
      return selectedSession &&
        !recentSessions.some((session) => session.id === selectedSession.id)
        ? [...recentSessions, selectedSession]
        : recentSessions;
    },
    initialData: initialSessions,
  });

  const { data: goals = initialGoals } = useQuery({
    queryKey: ["study-goals"],
    queryFn: listStudyGoals,
    initialData: initialGoals,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6 md:py-8">
      <header>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight">
          Study Workspace
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Deep focus, tracked accurately.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Main Timer Area */}
        <div className="md:col-span-2 space-y-4">
          <StudyTimer
            userId={userId}
            courses={courses}
            topics={topics}
            initialCourseId={initialCourseId}
            initialTopicId={initialTopicId}
          />
          <SessionHistory
            sessions={sessions}
            courses={courses}
            topics={topics}
            selectedSessionId={selectedSessionId}
          />
        </div>

        {/* Sidebar Area */}
        <div className="space-y-4">
          <StudyGoalsPanel goals={goals} sessions={sessions} />
          <FlashcardReviewPanel userId={userId} />
          
          <GlassCard className="p-5">
            <h2 className="text-sm font-semibold tracking-tight mb-2">Today&apos;s Stats</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total Study Time</p>
                <p className="font-mono text-2xl">
                  {sessions
                    .filter(s => new Date(s.start_time).toDateString() === new Date().toDateString())
                    .reduce((acc, s) => acc + s.duration_minutes, 0)} <span className="text-sm text-muted-foreground">mins</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Sessions</p>
                <p className="font-mono text-2xl">
                  {sessions.filter(s => new Date(s.start_time).toDateString() === new Date().toDateString()).length}
                </p>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}