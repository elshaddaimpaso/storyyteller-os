"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useAppearance, accentHexMap } from "@/stores/appearance";

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const { accent, customAccent, glassOpacity, glassBlur, bgImage } = useAppearance();

  useEffect(() => {
    const root = document.documentElement;
    const accentColor = accent === "custom" ? customAccent : accentHexMap[accent];
    
    // 1. Inject Accent Color
    root.style.setProperty("--accent-primary", accentColor);
    
    // 2. Inject Glass Settings (converted to proper CSS values)
    root.style.setProperty("--glass-opacity", `${glassOpacity}%`);
    root.style.setProperty("--glass-hover-opacity", `${Math.min(glassOpacity + 20, 100)}%`);
    root.style.setProperty("--glass-blur", `${glassBlur}px`);
    
    // 3. Inject Background Image
    if (bgImage) {
      root.style.setProperty("--bg-image", `url(${bgImage})`);
    } else {
      root.style.removeProperty("--bg-image");
    }
  }, [accent, customAccent, glassOpacity, glassBlur, bgImage]);

  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem>
      {children}
    </NextThemesProvider>
  );
}