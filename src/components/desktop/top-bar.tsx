"use client";

import { useEffect, useState } from "react";
import { Bell, Search, User } from "lucide-react";
import { useShell } from "@/stores/shell";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";

export function TopBar() {
  const setLauncherOpen = useShell((s) => s.setLauncherOpen);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const initial = setTimeout(tick, 0); // deferred — avoids sync setState in effect
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, []);

  const timeLabel =
    now?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ?? "--:--";
  const dateLabel =
    now?.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) ?? "";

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
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="size-4" />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Profile">
          <User className="size-4" />
        </Button>
      </div>
    </header>
  );
}