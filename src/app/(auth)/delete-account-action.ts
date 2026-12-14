"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function deleteAccount(
  formData: FormData
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "You must be signed in with an email account." };

  const confirmationEmail = String(formData.get("confirm_email") ?? "")
    .trim()
    .toLowerCase();
  if (confirmationEmail !== user.email.toLowerCase()) {
    return { error: "Enter your account email exactly to confirm deletion." };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter your current password to continue." };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return { error: "Account deletion is not configured on this server." };
  }

  const verifier = createSupabaseClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: verified, error: verificationError } =
    await verifier.auth.signInWithPassword({ email: user.email, password });
  if (verificationError || verified.user?.id !== user.id) {
    return { error: "Password verification failed." };
  }

  const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: deletionError } = await admin.auth.admin.deleteUser(user.id);
  if (deletionError) return { error: deletionError.message };

  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) {
    console.error("Account was deleted, but the local session could not be cleared:", signOutError);
  }
  return { error: null };
}
