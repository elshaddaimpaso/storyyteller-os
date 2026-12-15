"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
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
  const cookieStore = await cookies();
  const installationId = cookieStore.get("story-os-fcm-installation")?.value;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user && installationId) {
    const { error } = await supabase
      .from("fcm_installations")
      .delete()
      .eq("user_id", user.id)
      .eq("installation_id", installationId);
    if (error) {
      redirect(
        "/settings?error=" +
          encodeURIComponent("Could not remove this device's push registration.")
      );
    }
  }

  cookieStore.delete("story-os-fcm-installation");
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

export async function updateTimezone(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");
  const timezone = String(formData.get("timezone") ?? "Africa/Blantyre").trim();
  const reminder_time = String(formData.get("reminder_time") ?? "08:00").trim();
  const { error } = await supabase
    .from("profiles")
    .update({ timezone, reminder_time })
    .eq("id", user.id);
  if (error) redirect("/settings?error=" + encodeURIComponent(error.message));
  revalidatePath("/settings");
  redirect("/settings?message=" + encodeURIComponent("Timezone preferences updated."));
}

export async function saveAvatar(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again before changing your photo." };

  const avatar = formData.get("avatar");
  if (!(avatar instanceof File) || avatar.type !== "image/jpeg" || avatar.size > 200_000) {
    return { error: "The cropped photo must be a JPEG smaller than 200 KB." };
  }

  const path = `${user.id}/profile.jpg`;
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, avatar, {
      cacheControl: "3600",
      contentType: "image/jpeg",
      upsert: true,
    });

  if (uploadError) {
    if (uploadError.message.toLowerCase().includes("bucket not found")) {
      return {
        error:
          "Profile photo storage is not configured for this Supabase project. Apply supabase/migrations/20261214140000_profile_avatars.sql, then try again.",
      };
    }
    return { error: uploadError.message };
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: avatarUrl },
  });

  if (updateError) return { error: updateError.message };

  revalidatePath("/", "layout");
  return { avatarUrl };
}

export async function removeAvatar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again before changing your photo." };

  const { error: removeError } = await supabase.storage
    .from("avatars")
    .remove([`${user.id}/profile.jpg`]);
  if (removeError) return { error: removeError.message };

  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: null },
  });
  if (updateError) return { error: updateError.message };

  revalidatePath("/", "layout");
  return { avatarUrl: null };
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