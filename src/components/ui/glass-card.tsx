import { cn } from "@/lib/utils";

export function GlassCard({
  children,
  className,
  hover = false,
  onClick,
  ref,
  "data-widget-id": dataWidgetId,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  ref?: React.Ref<HTMLDivElement>;
  "data-widget-id"?: string;
}) {
  return (
    <div
      ref={ref}
      onClick={onClick}
      data-widget-id={dataWidgetId}
      className={cn(
        "glass-surface relative overflow-hidden rounded-2xl border border-white/10 shadow-lg transition-all duration-300",
        hover && "glass-surface-hover hover:shadow-xl",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-50" />
      {children}
    </div>
  );
}