"use client";

import { useEffect, useState } from "react";
import { LogOut, Search } from "lucide-react";
import { useShell } from "@/stores/shell";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { NotificationsBell } from "./notifications-bell";
import { signOut } from "@/app/(auth)/actions";
import type { Notification } from "@/lib/schemas/notifications";

export function TopBar({
  userEmail,
  displayName,
  initialNotifications,
  initialUnreadCount,
}: {
  userEmail: string;
  displayName: string;
  initialNotifications: Notification[];
  initialUnreadCount: number;
}) {
  const setLauncherOpen = useShell((s) => s.setLauncherOpen);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const initial = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, []);

  const timeLabel =
    now?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ??
    "--:--";
  const dateLabel =
    now?.toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) ?? "";

  const shortName = displayName || userEmail.split("@")[0] || "Owner";

  return (
    <header className="flex h-12 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur">
      <MobileNav />
      <div className="text-sm font-medium tracking-tight">STORY OS</div>
      <div className="ml-4 hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span>{dateLabel}</span>
        <span>{timeLabel}</span>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button
          onClick={() => setLauncherOpen(true)}
          className="hidden items-center gap-2 rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-accent md:flex"
          aria-label="Open app launcher"
        >
          <Search className="size-3.5" />
          <span>Search</span>
          <kbd className="rounded border px-1 text-[10px]">Ctrl K</kbd>
        </button>

        <NotificationsBell
          initialNotifications={initialNotifications}
          initialCount={initialUnreadCount}
        />

        <div className="hidden flex-col items-end px-2 md:flex">
          <span className="text-xs font-medium leading-tight">{shortName}</span>
          <span className="text-[10px] leading-tight text-muted-foreground">
            {userEmail}
          </span>
        </div>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="icon" aria-label="Sign out">
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}