import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  getStudySessionById,
  listRecentSessions,
  listStudyAcademicOptions,
  listStudyGoals,
} from "@/lib/queries/study";
import { StudyClient } from "./study-client";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ session?: string; course?: string; topic?: string }>;
}) {
  const { session: selectedSessionId, course: initialCourseId, topic: initialTopicId } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [sessions, goals, academicOptions, selectedSession] = await Promise.all([
    listRecentSessions(50),
    listStudyGoals(),
    listStudyAcademicOptions(),
    selectedSessionId ? getStudySessionById(selectedSessionId) : null,
  ]);
  const initialSessions =
    selectedSession && !sessions.some((session) => session.id === selectedSession.id)
      ? [...sessions, selectedSession]
      : sessions;

  return (
    <StudyClient
      userId={user.id}
      initialSessions={initialSessions}
      initialGoals={goals}
      courses={academicOptions.courses}
      topics={academicOptions.topics}
      selectedSessionId={selectedSessionId}
      initialCourseId={initialCourseId}
      initialTopicId={initialTopicId}
    />
  );
}