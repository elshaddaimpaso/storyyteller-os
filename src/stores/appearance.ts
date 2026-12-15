import { create } from "zustand";
import { persist } from "zustand/middleware";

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

export const dashboardWidgetOptions = [
  { id: "tasks-completed", label: "Tasks completed" },
  { id: "focus-timer", label: "Focus timer" },
  { id: "habits", label: "Today's habits" },
  { id: "due-today", label: "Tasks due today" },
  { id: "schedule", label: "Today's schedule" },
  { id: "active-projects", label: "Active projects" },
  { id: "assessments", label: "Assessments" },
  { id: "daily-review", label: "Daily review" },
  { id: "spiritual", label: "Spiritual" },
  { id: "relationships", label: "Relationships" },
] as const;

export type DashboardWidgetId = (typeof dashboardWidgetOptions)[number]["id"];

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
  glassOpacity: number; // 0 to 100
  glassBlur: number;    // 0 to 40
  bgImage: string | null;
  
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: PresetAccentColor) => void;
  setCustomAccent: (color: string) => void;
  setWidgetColor: (widgetId: DashboardWidgetId, color: string) => void;
  clearWidgetColor: (widgetId: DashboardWidgetId) => void;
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

  return {
    ...currentState,
    ...persisted,
    widgetColors:
      persistedWidgetColors === undefined
        ? currentState.widgetColors
        : normalizeWidgetColors(persistedWidgetColors),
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