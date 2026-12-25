import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUnreadNotifications } from "@/lib/queries/notifications";
import { TopBar } from "@/components/desktop/top-bar";
import { Sidebar } from "@/components/desktop/sidebar";
import { ContextPanel } from "@/components/desktop/context-panel";
import { Dock } from "@/components/desktop/dock";
import { AppLauncher } from "@/components/desktop/app-launcher";
import { QuickCapture } from "@/components/desktop/quick-capture";
import { MobileBottomNav } from "@/components/desktop/mobile-bottom-nav";
import { FirebaseNotificationActions } from "@/components/notifications/firebase-notification-actions";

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
    <div className="flex h-dvh w-full overflow-hidden bg-transparent p-2 md:p-4 gap-2 md:gap-4">
      {/* Accessibility: Skip to content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Left Sidebar */}
      <Sidebar />

      {/* Center Column (TopBar + Main Content) */}
      <div className="flex flex-1 flex-col gap-2 md:gap-4 min-w-0">
        <TopBar
          userEmail={user.email ?? ""}
          displayName={profileRes.data?.display_name ?? ""}
          avatarUrl={
            typeof user.user_metadata.avatar_url === "string"
              ? user.user_metadata.avatar_url
              : null
          }
          initialNotifications={unread.notifications}
          initialUnreadCount={unread.count}
        />
        
        <main 
          id="main-content" 
          className="relative flex-1 overflow-x-hidden overflow-y-auto rounded-2xl pb-24 md:pb-0"
        >
          {children}
        </main>
      </div>

      {/* Right Context Panel */}
      <ContextPanel userId={user.id} />

      {/* Floating Dock */}
      <Dock />
      <MobileBottomNav />
      <AppLauncher />
      <QuickCapture userId={user.id} />
      <FirebaseNotificationActions />
    </div>
  );
}