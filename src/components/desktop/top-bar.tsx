"use client";

import { useEffect, useState } from "react";
import { LogOut, Plus, Search } from "lucide-react";
import { useShell } from "@/stores/shell";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { NotificationsBell } from "./notifications-bell";
import { signOut } from "@/app/(auth)/actions";
import type { Notification } from "@/lib/schemas/notifications";
import { GlassCard } from "@/components/ui/glass-card";

export function TopBar({
  userEmail,
  displayName,
  avatarUrl,
  initialNotifications,
  initialUnreadCount,
}: {
  userEmail: string;
  displayName: string;
  avatarUrl: string | null;
  initialNotifications: Notification[];
  initialUnreadCount: number;
}) {
  const setLauncherOpen = useShell((s) => s.setLauncherOpen);
  const setCaptureOpen = useShell((s) => s.setCaptureOpen);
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
    now?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ?? "--:--";
  const dateLabel =
    now?.toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) ?? "";

  const shortName = displayName || userEmail.split("@")[0] || "Owner";
  const initial = shortName.slice(0, 1).toUpperCase();

  return (
    <GlassCard className="z-50 flex h-14 shrink-0 items-center gap-3 overflow-visible px-4">
      <MobileNav />

      <div className="hidden items-center gap-3 text-xs text-muted-foreground md:flex">
        <span>{dateLabel}</span>
        <span className="font-mono tabular-nums">{timeLabel}</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          onClick={() => setCaptureOpen(true)}
          className="flex size-8 items-center justify-center rounded-xl border border-white/5 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)]/25"
          aria-label="Quick capture"
        >
          <Plus className="size-4" strokeWidth={2} />
        </button>
        <button
          onClick={() => setLauncherOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-white/5 bg-black/20 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          aria-label="Open search and quick capture"
        >
          <Search className="size-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Search / capture</span>
          <kbd className="hidden rounded bg-white/10 px-1 py-px font-mono text-[10px] md:block">
            ⌘K
          </kbd>
        </button>

        <NotificationsBell
          initialNotifications={initialNotifications}
          initialCount={initialUnreadCount}
        />

        <div className="mx-1 h-6 w-px bg-white/10" aria-hidden />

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
            className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 text-[11px] font-semibold text-foreground"
          >
            {avatarUrl ? (
              <span
                className="size-full bg-cover bg-center"
                style={{ backgroundImage: `url(${JSON.stringify(avatarUrl)})` }}
              />
            ) : (
              initial
            )}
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
    </GlassCard>
  );
}