import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  Contact,
  FollowUp,
  Meeting,
} from "@/lib/schemas/relationships";
import { RelationshipsClient } from "./relationships-client";

function todayLocalDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [contactsRes, followUpsRes, meetingsRes] = await Promise.all([
    supabase
      .from("contacts")
      .select("*")
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("follow_ups")
      .select("*")
      .is("deleted_at", null)
      .order("status")
      .order("due_on", { ascending: true }),
    supabase
      .from("meetings")
      .select("*")
      .is("deleted_at", null)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  return (
    <RelationshipsClient
      today={todayLocalDate()}
      initialContacts={(contactsRes.data ?? []) as Contact[]}
      initialFollowUps={(followUpsRes.data ?? []) as FollowUp[]}
      initialMeetings={(meetingsRes.data ?? []) as Meeting[]}
    />
  );
}