"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect("/sign-in?error=" + encodeURIComponent(error.message));
  }
  redirect("/command-centre");
}

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const display_name = String(formData.get("display_name") ?? "");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name } },
  });

  if (error) {
    redirect("/sign-up?error=" + encodeURIComponent(error.message));
  }
  if (!data.session) {
    redirect(
      "/sign-up?message=" +
        encodeURIComponent("Check your email to confirm your account, then sign in.")
    );
  }
  redirect("/command-centre");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

export async function updateDisplayName(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const display_name = String(formData.get("display_name") ?? "").trim();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name })
    .eq("id", user.id);

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(error.message));
  }
  revalidatePath("/settings");
  redirect("/settings?message=" + encodeURIComponent("Profile updated."));
}

export async function resetPassword(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  
  // Use the environment variable, or fall back to the production URL if missing
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://storyyos.vercel.app";
  
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/update-password`,
  });

  if (error) {
    redirect("/forgot-password?error=" + encodeURIComponent(error.message));
  }
  
  redirect("/forgot-password?message=" + encodeURIComponent("Check your email for a password reset link."));
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient();
  const password = String(formData.get("password") ?? "");
  
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect("/update-password?error=" + encodeURIComponent(error.message));
  }
  
  redirect("/command-centre");
}