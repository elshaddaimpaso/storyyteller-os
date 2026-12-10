import { cn } from "@/lib/utils";

type Tone = "default" | "info" | "success" | "warning" | "danger";

const toneClass: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  info: "bg-accent-blue/12 text-accent-blue",
  success: "bg-accent-green/12 text-accent-green",
  warning: "bg-accent-amber/12 text-accent-amber",
  danger: "bg-accent-rose/12 text-accent-rose",
};

export function PriorityBadge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        toneClass[tone],
        className
      )}
    >
      {children}
    </span>
  );
}