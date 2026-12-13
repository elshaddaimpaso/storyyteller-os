import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AccentColor = "lime" | "cyan" | "blue" | "purple" | "rose" | "orange";
export type ThemeMode = "light" | "dark" | "system";

export const accentHexMap: Record<AccentColor, string> = {
  lime: "#a3e635",
  cyan: "#22d3ee",
  blue: "#60a5fa",
  purple: "#a78bfa",
  rose: "#fb7185",
  orange: "#fb923c",
};

type AppearanceState = {
  theme: ThemeMode;
  accent: AccentColor;
  glassOpacity: number; // 0 to 100
  glassBlur: number;    // 0 to 40
  bgImage: string | null;
  
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentColor) => void;
  setGlassOpacity: (val: number) => void;
  setGlassBlur: (val: number) => void;
  setBgImage: (url: string | null) => void;
  reset: () => void;
};

const defaults = {
  theme: "dark" as ThemeMode,
  accent: "lime" as AccentColor,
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
      setGlassOpacity: (glassOpacity) => set({ glassOpacity }),
      setGlassBlur: (glassBlur) => set({ glassBlur }),
      setBgImage: (bgImage) => set({ bgImage }),
      reset: () => set(defaults),
    }),
    { name: "story-os-appearance" }
  )
);