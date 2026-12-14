import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  listNotifications,
  generateNotificationsForUser,
  getNotificationsLastRun,
} from "@/lib/queries/notifications";
import { NotificationsClient } from "./notifications-client";

// Module-scope helper — keeps impure Date.now() out of the component body.
const nowMs = (): number => Date.now();
const FIVE_MINUTES_MS = 5 * 60 * 1000;

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const lastRun = await getNotificationsLastRun();
  const stale = !lastRun || nowMs() - lastRun.getTime() > FIVE_MINUTES_MS;
  let generationError: string | null = null;
  if (stale) {
    const result = await generateNotificationsForUser();
    generationError = result.error;
  }

  const notifications = await listNotifications(100);

  return (
    <NotificationsClient
      initialNotifications={notifications}
      initialGenerationError={generationError}
    />
  );
}