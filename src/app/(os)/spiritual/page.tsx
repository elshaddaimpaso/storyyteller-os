import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  ScriptureBookmark,
  Prayer,
  SpiritualReflection,
} from "@/lib/schemas/spiritual";
import { SpiritualClient } from "./spiritual-client";

function todayLocalDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [bookmarksRes, prayersRes, reflectionsRes] = await Promise.all([
    supabase
      .from("scripture_bookmarks")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("prayers")
      .select("*")
      .is("deleted_at", null)
      .order("answered", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("spiritual_reflections")
      .select("*")
      .is("deleted_at", null)
      .order("reflection_date", { ascending: false }),
  ]);

  return (
    <SpiritualClient
      today={todayLocalDate()}
      initialBookmarks={(bookmarksRes.data ?? []) as ScriptureBookmark[]}
      initialPrayers={(prayersRes.data ?? []) as Prayer[]}
      initialReflections={
        (reflectionsRes.data ?? []) as SpiritualReflection[]
      }
    />
  );
}