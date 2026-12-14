import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { KnowledgeClient } from "./knowledge-client";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { new: isNew } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  return (
    <KnowledgeClient 
      userId={user.id} 
      isNew={isNew === "true"} 
    />
  );
}