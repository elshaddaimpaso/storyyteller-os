import type { LucideIcon } from "lucide-react";

export function ModulePlaceholder({
  title,
  description,
  milestone,
  icon: Icon,
}: {
  title: string;
  description: string;
  milestone: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="flex flex-col items-start gap-4">
        {Icon && (
          <div className="rounded-lg border bg-card p-3">
            <Icon className="size-6 text-muted-foreground" />
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Not yet implemented — planned for {milestone}.
        </p>
      </div>
    </div>
  );
}