import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listRecentSessions, listStudyGoals } from "@/lib/queries/study";
import { StudyClient } from "./study-client";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [sessions, goals] = await Promise.all([
    listRecentSessions(50),
    listStudyGoals(),
  ]);

  return <StudyClient userId={user.id} initialSessions={sessions} initialGoals={goals} />;
}