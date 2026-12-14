import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AccountabilityClient } from "./accountability-client";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  return <AccountabilityClient userId={user.id} />;
}