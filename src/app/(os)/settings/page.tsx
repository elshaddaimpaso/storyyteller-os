import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut, updateDisplayName, updateTimezone } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { AppearanceSettingsWrapper } from "@/components/appearance/appearance-settings-wrapper";
import { DashboardWidgetSettings } from "@/components/appearance/dashboard-widget-settings";
import { ExportButton } from "./export-button";
import { DeleteAccountForm } from "./delete-account-form";
import { AvatarSettings } from "./avatar-settings";
import { WeatherLocationSettings } from "./weather-location-settings";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; tab?: string }>;
}) {
  const { error, message, tab = "profile" } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your personal environment.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-px">
        <Link
          href="/settings?tab=profile"
          className={`px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
            tab === "profile"
              ? "border-[var(--accent-primary)] text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Profile
        </Link>
        <Link
          href="/settings?tab=appearance"
          className={`px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
            tab === "appearance"
              ? "border-[var(--accent-primary)] text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Appearance
        </Link>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {message}
        </p>
      )}

      {/* Render both, hide the inactive one */}
      <div className={tab === "profile" ? "block space-y-6" : "hidden"}>
        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold mb-4">Account</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-white/5 pb-2">
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="font-mono text-xs">{user.id}</dd>
            </div>
          </dl>
        </GlassCard>

        <GlassCard className="p-5">
          <AvatarSettings
            initialAvatarUrl={
              typeof user.user_metadata.avatar_url === "string"
                ? user.user_metadata.avatar_url
                : null
            }
          />
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold mb-4">Display name</h2>
          <form action={updateDisplayName} className="flex gap-2">
            <input
              name="display_name"
              defaultValue={profile?.display_name ?? ""}
              placeholder="Your name"
              className="flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
            <Button type="submit" variant="outline" className="border-white/10">
              Save
            </Button>
          </form>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold mb-4">Time and reminders</h2>
          <form action={updateTimezone} className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">
              Timezone
              <input
                name="timezone"
                defaultValue={profile?.timezone ?? "Africa/Blantyre"}
                placeholder="Africa/Blantyre"
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-foreground"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Daily reminder time
              <input
                name="reminder_time"
                type="time"
                defaultValue={profile?.reminder_time ?? "08:00"}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-foreground"
              />
            </label>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" variant="outline" className="border-white/10">Save preferences</Button>
            </div>
          </form>
        </GlassCard>

        <WeatherLocationSettings />

        <GlassCard className="p-5">
        <h2 className="text-sm font-semibold mb-2">Data</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Download a complete JSON backup of every record in your account.
        </p>
        <ExportButton userId={user.id} />
      </GlassCard>

        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold mb-4">Session</h2>
          <form action={signOut}>
            <Button type="submit" variant="outline" className="border-white/10 text-destructive hover:text-destructive">
              Sign out
            </Button>
          </form>
        </GlassCard>

        <GlassCard className="space-y-4 border-destructive/40 p-5">
          <div>
            <h2 className="text-sm font-semibold text-destructive">Delete account</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              This permanently deletes your account. Export a backup first if you
              want to keep a copy of your data.
            </p>
          </div>
          <DeleteAccountForm userId={user.id} email={user.email ?? ""} />
        </GlassCard>
      </div>

      <div className={tab === "appearance" ? "block space-y-6" : "hidden"}>
        <DashboardWidgetSettings />
        <AppearanceSettingsWrapper />
      </div>
    </div>
  );
}