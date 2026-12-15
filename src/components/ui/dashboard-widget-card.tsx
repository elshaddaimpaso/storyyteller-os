"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useAppearance, type DashboardWidgetId } from "@/stores/appearance";
import { cn } from "@/lib/utils";
import { GlassCard } from "./glass-card";

type DashboardWidgetCardProps = {
  widgetId: DashboardWidgetId;
  children: ReactNode;
  className?: string;
  variant?: "glass" | "surface";
};

function isHexColor(value: string): boolean {
  return /^#[\da-f]{6}$/i.test(value);
}

export function DashboardWidgetCard({
  widgetId,
  children,
  className,
  variant = "glass",
}: DashboardWidgetCardProps) {
  const color = useAppearance((state) => state.widgetColors?.[widgetId]);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;
    cardRef.current.style.backgroundImage =
      color && isHexColor(color)
        ? `linear-gradient(${color}55, ${color}55)`
        : "";
  }, [color]);

  if (variant === "glass") {
    return (
      <GlassCard
        ref={cardRef}
        className={className}
        data-widget-id={widgetId}
      >
        {children}
      </GlassCard>
    );
  }

  return (
    <section
      ref={cardRef}
      className={cn("rounded-xl border bg-card p-5 shadow-soft", className)}
      data-widget-id={widgetId}
    >
      {children}
    </section>
  );
}
