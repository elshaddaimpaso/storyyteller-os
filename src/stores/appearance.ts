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
  glassOpacity: number; // 0 to 100
  glassBlur: number;    // 0 to 40
  bgImage: string | null;
  
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: PresetAccentColor) => void;
  setCustomAccent: (color: string) => void;
  setGlassOpacity: (val: number) => void;
  setGlassBlur: (val: number) => void;
  setBgImage: (url: string | null) => void;
  reset: () => void;
};

const defaults = {
  theme: "dark" as ThemeMode,
  accent: "lime" as AccentColor,
  customAccent: "#a3e635",
  glassOpacity: 60, // Default 60% opacity
  glassBlur: 16,    // Default 16px blur
  bgImage: null,
};

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      ...defaults,
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      setCustomAccent: (customAccent) => set({ accent: "custom", customAccent }),
      setGlassOpacity: (glassOpacity) => set({ glassOpacity }),
      setGlassBlur: (glassBlur) => set({ glassBlur }),
      setBgImage: (bgImage) => set({ bgImage }),
      reset: () => set(defaults),
    }),
    { name: "story-os-appearance" }
  )
);