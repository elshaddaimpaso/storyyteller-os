"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { dockItems } from "@/lib/nav";
import { GlassCard } from "@/components/ui/glass-card";

export function Dock() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-6 left-1/2 z-40 hidden -translate-x-1/2 md:block">
      <GlassCard className="flex items-end gap-1.5 p-2 rounded-[28px]">
        {dockItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              className={cn(
                "flex size-11 flex-col items-center justify-center rounded-2xl transition-all duration-200",
                active
                  ? "bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] shadow-sm"
                  : "text-muted-foreground hover:-translate-y-1 hover:bg-white/10 hover:text-foreground"
              )}
            >
              <Icon
                className="size-5"
                strokeWidth={active ? 2.5 : 1.75}
              />
            </Link>
          );
        })}
      </GlassCard>
    </div>
  );
}