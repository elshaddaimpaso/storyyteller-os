import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Accent } from "./stat-card";
import { accentIconBg } from "./stat-card";

export type ActivityItem = {
  id: string;
  when: string; // ISO
  label: string;
  detail?: string;
  icon: LucideIcon;
  accent: Accent;
};

export function ActivityTimeline({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        No activity yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.id} className="flex items-start gap-3">
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md",
                accentIconBg[item.accent]
              )}
            >
              <Icon className="size-3.5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium leading-tight">
                {item.label}
              </p>
              {item.detail && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.detail}
                </p>
              )}
            </div>
            <time className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
              {new Date(item.when).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </time>
          </li>
        );
      })}
    </ul>
  );
}