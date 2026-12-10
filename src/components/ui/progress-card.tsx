import type { LucideIcon } from "lucide-react";
import { ProgressBar } from "./progress-bar";
import type { Accent } from "./stat-card";
import { accentIconBg } from "./stat-card";
import { cn } from "@/lib/utils";

export function ProgressCard({
  title,
  subtitle,
  value,
  max,
  formatValue,
  icon: Icon,
  accent = "green",
}: {
  title: string;
  subtitle?: string;
  value: number;
  max: number;
  formatValue?: (v: number, max: number) => string;
  icon?: LucideIcon;
  accent?: Accent;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="rounded-xl border bg-card p-4 shadow-soft">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {Icon && (
              <div
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-md",
                  accentIconBg[accent]
                )}
              >
                <Icon className="size-3.5" strokeWidth={1.75} />
              </div>
            )}
            <p className="truncate text-sm font-medium">{title}</p>
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {formatValue ? formatValue(value, max) : `${value}/${max}`}
        </span>
      </div>
      <ProgressBar value={pct} accent={accent} size="sm" />
    </div>
  );
}