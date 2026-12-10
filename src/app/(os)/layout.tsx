import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUnreadNotifications } from "@/lib/queries/notifications";
import { TopBar } from "@/components/desktop/top-bar";
import { Sidebar } from "@/components/desktop/sidebar";
import { ContextPanel } from "@/components/desktop/context-panel";
import { Dock } from "@/components/desktop/dock";
import { AppLauncher } from "@/components/desktop/app-launcher";

export default async function OSLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [profileRes, unread] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .single(),
    getUnreadNotifications(5),
  ]);

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* Accessibility: Skip to content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <TopBar
        userEmail={user.email ?? ""}
        displayName={profileRes.data?.display_name ?? ""}
        initialNotifications={unread.notifications}
        initialUnreadCount={unread.count}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main id="main-content" className="flex-1 overflow-y-auto">
          {children}
        </main>
        <ContextPanel />
      </div>

      <Dock />
      <AppLauncher />
    </div>
  );
}