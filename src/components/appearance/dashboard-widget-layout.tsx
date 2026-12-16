"use client";

import {
  isValidElement,
  cloneElement,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useAppearance, type DashboardWidgetId } from "@/stores/appearance";

export function DashboardWidgetLayout({
  widgetId,
  children,
}: {
  widgetId: DashboardWidgetId;
  children: ReactNode;
}) {
  const [hasMounted, setHasMounted] = useState(false);
  const safeHiddenWidgetIds = useAppearance((state) =>
    Array.isArray(state.hiddenWidgetIds) ? state.hiddenWidgetIds : []
  );
  const safeWidgetOrder = useAppearance((state) =>
    Array.isArray(state.widgetOrder) ? state.widgetOrder : []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setHasMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (
    hasMounted &&
    Array.isArray(safeHiddenWidgetIds) &&
    safeHiddenWidgetIds.includes(widgetId)
  ) {
    return null;
  }
  if (!isValidElement(children)) return children;
  const element = children as ReactElement<{ style?: React.CSSProperties }>;
  if (!hasMounted) return element;

  return cloneElement(element, {
    style: {
      ...element.props.style,
      order: Math.max(0, safeWidgetOrder.indexOf(widgetId)),
    },
  });
}
