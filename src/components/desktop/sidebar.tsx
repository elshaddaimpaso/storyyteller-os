"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navGroups } from "@/lib/nav";
import { GlassCard } from "@/components/ui/glass-card";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <GlassCard className="hidden w-60 shrink-0 flex-col md:flex">
      <div className="flex h-14 items-center border-b border-white/5 px-4">
        <span className="text-[15px] font-semibold tracking-tight text-foreground">
          STORY OS
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto p-3 pt-4 text-sm custom-scrollbar">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] transition-all duration-200",
                        active
                          ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[var(--accent-primary)]"
                        />
                      )}
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-[var(--accent-primary)]" : ""
                        )}
                        strokeWidth={active ? 2 : 1.75}
                      />
                      <span className={active ? "font-medium" : ""}>
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </GlassCard>
  );
}