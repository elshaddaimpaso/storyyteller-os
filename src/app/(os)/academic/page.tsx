import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AcademicClient } from "./academic-client";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  return <AcademicClient userId={user.id} />;
}