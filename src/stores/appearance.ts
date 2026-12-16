import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  dashboardWidgetOptions,
  type DashboardWidgetId,
} from "@/lib/dashboard-widgets";

export { dashboardWidgetOptions } from "@/lib/dashboard-widgets";
export type { DashboardWidgetId } from "@/lib/dashboard-widgets";

export type AccentColor =
  | "lime"
  | "cyan"
  | "blue"
  | "purple"
  | "rose"
  | "orange"
  | "red"
  | "amber"
  | "emerald"
  | "teal"
  | "indigo"
  | "pink"
  | "custom";
export type PresetAccentColor = Exclude<AccentColor, "custom">;
export type ThemeMode = "light" | "dark" | "system";

export const accentHexMap: Record<PresetAccentColor, string> = {
  lime: "#a3e635",
  cyan: "#22d3ee",
  blue: "#60a5fa",
  purple: "#a78bfa",
  rose: "#fb7185",
  orange: "#fb923c",
  red: "#f87171",
  amber: "#fbbf24",
  emerald: "#34d399",
  teal: "#2dd4bf",
  indigo: "#818cf8",
  pink: "#f472b6",
};

type AppearanceState = {
  theme: ThemeMode;
  accent: AccentColor;
  customAccent: string;
  widgetColors: Partial<Record<DashboardWidgetId, string>>;
  hiddenWidgetIds: DashboardWidgetId[];
  widgetOrder: DashboardWidgetId[];
  glassOpacity: number; // 0 to 100
  glassBlur: number;    // 0 to 40
  bgImage: string | null;
  
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: PresetAccentColor) => void;
  setCustomAccent: (color: string) => void;
  setWidgetColor: (widgetId: DashboardWidgetId, color: string) => void;
  clearWidgetColor: (widgetId: DashboardWidgetId) => void;
  toggleWidgetVisibility: (widgetId: DashboardWidgetId) => void;
  moveWidget: (widgetId: DashboardWidgetId, direction: "up" | "down") => void;
  setGlassOpacity: (val: number) => void;
  setGlassBlur: (val: number) => void;
  setBgImage: (url: string | null) => void;
  reset: () => void;
};

const defaults = {
  theme: "dark" as ThemeMode,
  accent: "lime" as AccentColor,
  customAccent: "#a3e635",
  widgetColors: {},
  hiddenWidgetIds: [] as DashboardWidgetId[],
  widgetOrder: dashboardWidgetOptions.map(({ id }) => id),
  glassOpacity: 60, // Default 60% opacity
  glassBlur: 16,    // Default 16px blur
  bgImage: null,
};

function normalizeWidgetColors(value: unknown) {
  const widgetColors: Partial<Record<DashboardWidgetId, string>> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return widgetColors;
  }
  for (const { id } of dashboardWidgetOptions) {
    const color = (value as Record<string, unknown>)[id];
    if (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) {
      widgetColors[id] = color;
    }
  }
  return widgetColors;
}

function normalizeWidgetIds(value: unknown): DashboardWidgetId[] {
  if (!Array.isArray(value)) return [];
  const valid = new Set(dashboardWidgetOptions.map(({ id }) => id));
  return value.filter(
    (id): id is DashboardWidgetId =>
      typeof id === "string" && valid.has(id as DashboardWidgetId)
  );
}

function normalizeWidgetOrder(value: unknown): DashboardWidgetId[] {
  const requested = normalizeWidgetIds(value);
  const requestedSet = new Set(requested);
  return [
    ...requested,
    ...dashboardWidgetOptions
      .map(({ id }) => id)
      .filter((id) => !requestedSet.has(id)),
  ];
}

export function mergeAppearanceState(
  persistedState: unknown,
  currentState: AppearanceState
): AppearanceState {
  const persisted =
    persistedState && typeof persistedState === "object"
      ? (persistedState as Partial<AppearanceState>)
      : {};
  const persistedWidgetColors = (
    persistedState as Record<string, unknown> | null
  )?.widgetColors;
  const persistedHiddenWidgetIds = (
    persistedState as Record<string, unknown> | null
  )?.hiddenWidgetIds;
  const persistedWidgetOrder = (
    persistedState as Record<string, unknown> | null
  )?.widgetOrder;

  return {
    ...currentState,
    ...persisted,
    widgetColors:
      persistedWidgetColors === undefined
        ? currentState.widgetColors
        : normalizeWidgetColors(persistedWidgetColors),
    hiddenWidgetIds:
      persistedHiddenWidgetIds === undefined
        ? currentState.hiddenWidgetIds
        : normalizeWidgetIds(persistedHiddenWidgetIds),
    widgetOrder:
      persistedWidgetOrder === undefined
        ? currentState.widgetOrder
        : normalizeWidgetOrder(persistedWidgetOrder),
  };
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      ...defaults,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setCustomAccent: (customAccent) => set({ accent: "custom", customAccent }),
      setWidgetColor: (widgetId, color) =>
        set((state) => ({
          widgetColors: { ...state.widgetColors, [widgetId]: color },
        })),
      clearWidgetColor: (widgetId) =>
        set((state) => {
          const widgetColors = { ...state.widgetColors };
          delete widgetColors[widgetId];
          return { widgetColors };
        }),
      toggleWidgetVisibility: (widgetId) =>
        set((state) => ({
          hiddenWidgetIds: Array.isArray(state.hiddenWidgetIds)
            ? state.hiddenWidgetIds.includes(widgetId)
              ? state.hiddenWidgetIds.filter((id) => id !== widgetId)
              : [...state.hiddenWidgetIds, widgetId]
            : [widgetId],
        })),
      moveWidget: (widgetId, direction) =>
        set((state) => {
          const order = normalizeWidgetOrder(state.widgetOrder);
          const index = order.indexOf(widgetId);
          const target = direction === "up" ? index - 1 : index + 1;
          if (index < 0 || target < 0 || target >= order.length) return state;
          [order[index], order[target]] = [order[target], order[index]];
          return { widgetOrder: order };
        }),
      setGlassOpacity: (glassOpacity) => set({ glassOpacity }),
      setGlassBlur: (glassBlur) => set({ glassBlur }),
      setBgImage: (bgImage) => set({ bgImage }),
      reset: () => set(defaults),
    }),
    {
      name: "story-os-appearance",
      merge: mergeAppearanceState,
    }
  )
);