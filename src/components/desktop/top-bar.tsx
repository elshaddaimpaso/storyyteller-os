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
  const initial = shortName.slice(0, 1).toUpperCase();

  return (
    <header className="flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <MobileNav />

      <div className="flex items-baseline gap-3">
        <span className="text-[15px] font-semibold tracking-tight">
          STORY OS
        </span>
        <span className="hidden text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70 lg:inline">
          Think · Learn · Build · Live
        </span>
      </div>

      <div className="ml-2 hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span aria-hidden className="text-border">
          ·
        </span>
        <span>{dateLabel}</span>
        <span className="font-mono tabular-nums">{timeLabel}</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={() => setLauncherOpen(true)}
          className="hidden items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
          aria-label="Open app launcher"
        >
          <Search className="size-3.5" strokeWidth={1.75} />
          <span>Search</span>
          <kbd className="rounded border bg-muted px-1 py-px font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        <NotificationsBell
          initialNotifications={initialNotifications}
          initialCount={initialUnreadCount}
        />

        <div className="mx-1 h-6 w-px bg-border" aria-hidden />

        <div className="flex items-center gap-2">
          <div className="hidden flex-col items-end pr-0.5 md:flex">
            <span className="text-[11.5px] font-medium leading-tight">
              {shortName}
            </span>
            <span className="text-[10px] leading-tight text-muted-foreground">
              {userEmail}
            </span>
          </div>
          <div
            aria-hidden
            className="flex size-8 items-center justify-center rounded-full border bg-muted text-[11px] font-semibold text-foreground"
          >
            {initial}
          </div>
        </div>

        <form action={signOut}>
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-4" strokeWidth={1.75} />
          </Button>
        </form>
      </div>
    </header>
  );
}