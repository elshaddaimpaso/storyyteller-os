"use client";

import { dashboardWidgetOptions } from "@/lib/dashboard-widgets";
import { useAppearance } from "@/stores/appearance";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";

export function DashboardWidgetSettings() {
  const hiddenWidgetIds = useAppearance((state) => state.hiddenWidgetIds);
  const widgetOrder = useAppearance((state) => state.widgetOrder);
  const toggleWidgetVisibility = useAppearance(
    (state) => state.toggleWidgetVisibility
  );
  const moveWidget = useAppearance((state) => state.moveWidget);

  const safeHiddenWidgetIds = Array.isArray(hiddenWidgetIds)
    ? hiddenWidgetIds
    : [];
  const safeWidgetOrder = Array.isArray(widgetOrder)
    ? widgetOrder
    : dashboardWidgetOptions.map(({ id }) => id);

  return (
    <GlassCard className="space-y-3 p-5">
      <div>
        <h2 className="text-sm font-semibold tracking-tight">
          Dashboard widgets
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Choose which widgets appear on the Command Centre and adjust their order.
        </p>
      </div>
      <ul className="divide-y divide-white/5">
        {safeWidgetOrder.map((widgetId, index) => {
          const widget = dashboardWidgetOptions.find(
            (item) => item.id === widgetId
          );
          if (!widget) return null;
          const hidden = safeHiddenWidgetIds.includes(widgetId);

          return (
            <li key={widgetId} className="flex items-center gap-2 py-2">
              <button
                type="button"
                onClick={() => toggleWidgetVisibility(widgetId)}
                className="min-w-0 flex-1 text-left text-xs"
                aria-pressed={!hidden}
              >
                {hidden ? "Show " : "Hide "}
                <span className="font-medium">{widget.label}</span>
              </button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => moveWidget(widgetId, "up")}
                disabled={index === 0}
                aria-label={`Move ${widget.label} up`}
                className="size-8 text-xs"
              >
                ↑
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => moveWidget(widgetId, "down")}
                disabled={index === safeWidgetOrder.length - 1}
                aria-label={`Move ${widget.label} down`}
                className="size-8 text-xs"
              >
                ↓
              </Button>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
