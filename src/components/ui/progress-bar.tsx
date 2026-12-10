import { cn } from "@/lib/utils";
import type { Accent } from "./stat-card";
import { accentBg } from "./stat-card";

export function ProgressBar({
  value,
  accent = "green",
  size = "sm",
  className,
}: {
  value: number; // 0-100
  accent?: Accent;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const height =
    size === "xs" ? "h-1" : size === "md" ? "h-2" : "h-1.5";
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-muted",
        height,
        className
      )}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", accentBg[accent])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}