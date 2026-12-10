import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CalendarEvent } from "@/lib/schemas/productivity";
import { CalendarClient } from "./calendar-client";

export const instant = false;

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: events } = await supabase
    .from("calendar_events")
    .select("*")
    .is("deleted_at", null)
    .order("starts_at", { ascending: true });

  return <CalendarClient initialEvents={(events ?? []) as CalendarEvent[]} />;
}