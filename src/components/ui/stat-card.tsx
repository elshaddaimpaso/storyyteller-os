import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Accent =
  | "blue"
  | "green"
  | "purple"
  | "amber"
  | "rose"
  | "cyan"
  | "neutral";

export const accentIconBg: Record<Accent, string> = {
  blue: "bg-accent-blue/10 text-accent-blue",
  green: "bg-accent-green/10 text-accent-green",
  purple: "bg-accent-purple/10 text-accent-purple",
  amber: "bg-accent-amber/10 text-accent-amber",
  rose: "bg-accent-rose/10 text-accent-rose",
  cyan: "bg-accent-cyan/10 text-accent-cyan",
  neutral: "bg-muted text-muted-foreground",
};

export const accentText: Record<Accent, string> = {
  blue: "text-accent-blue",
  green: "text-accent-green",
  purple: "text-accent-purple",
  amber: "text-accent-amber",
  rose: "text-accent-rose",
  cyan: "text-accent-cyan",
  neutral: "text-foreground",
};

export const accentBg: Record<Accent, string> = {
  blue: "bg-accent-blue",
  green: "bg-accent-green",
  purple: "bg-accent-purple",
  amber: "bg-accent-amber",
  rose: "bg-accent-rose",
  cyan: "bg-accent-cyan",
  neutral: "bg-foreground",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  accent?: Accent;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-soft transition-colors hover:border-border/80">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            accentIconBg[accent]
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </div>
      </div>

      <div className="mt-4">
        <p
          className={cn(
            "font-mono text-3xl font-medium leading-none tabular-nums",
            accent === "neutral" ? "text-foreground" : accentText[accent]
          )}
        >
          {value}
        </p>
        {hint && (
          <p className="mt-2 text-xs leading-snug text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}