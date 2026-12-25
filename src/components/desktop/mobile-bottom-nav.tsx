"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, GraduationCap, ListChecks, Calendar, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { label: "Home", href: "/command-centre", icon: LayoutDashboard },
  { label: "Study", href: "/study", icon: GraduationCap },
  { label: "Tasks", href: "/tasks", icon: ListChecks },
  { label: "Calendar", href: "/calendar", icon: Calendar },
  { label: "Notes", href: "/knowledge", icon: BookOpen },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-3 bottom-3 z-40 grid h-[68px] grid-cols-5 rounded-2xl border border-white/10 bg-background/88 px-1 shadow-2xl backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium transition-colors",
              active
                ? "text-[var(--accent-primary)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active && (
              <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--accent-primary)]" />
            )}
            <Icon className="size-5" strokeWidth={active ? 2.5 : 1.75} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
