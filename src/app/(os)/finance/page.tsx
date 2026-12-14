import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FinanceClient } from "./finance-client";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: profile } = await supabase.from("profiles").select("currency").eq("id", user.id).single();

  return (
    <FinanceClient 
      userId={user.id} 
      defaultCurrency={profile?.currency ?? "MWK"} 
    />
  );
}