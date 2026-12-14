"use client";

import { useTheme } from "next-themes";
import {
  useAppearance,
  accentHexMap,
  type PresetAccentColor,
  type ThemeMode,
} from "@/stores/appearance";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Monitor, Image as ImageIcon, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const accents: PresetAccentColor[] = [
  "lime",
  "cyan",
  "blue",
  "purple",
  "rose",
  "orange",
  "red",
  "amber",
  "emerald",
  "teal",
  "indigo",
  "pink",
];

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const { 
    accent, setAccent, customAccent, setCustomAccent,
    glassOpacity, setGlassOpacity, 
    glassBlur, setGlassBlur,
    bgImage, setBgImage,
    reset
  } = useAppearance();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Please upload an image smaller than 2MB to ensure it saves locally.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setBgImage(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-5">
        <h3 className="text-sm font-semibold tracking-tight mb-4">Theme</h3>
        <div className="flex gap-2">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id as ThemeMode)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-xl border p-3 text-sm transition-all",
                theme === t.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                  : "border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5"
              )}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <h3 className="text-sm font-semibold tracking-tight mb-4">Accent Colour</h3>
        <div className="flex flex-wrap gap-3">
          {accents.map((color) => (
            <button
              key={color}
              onClick={() => setAccent(color)}
              aria-pressed={accent === color}
              className={cn(
                "group relative flex size-10 items-center justify-center rounded-full transition-transform hover:scale-110",
                accent === color && "ring-2 ring-white ring-offset-2 ring-offset-background"
              )}
              style={{ backgroundColor: accentHexMap[color] }}
              aria-label={`Set accent to ${color}`}
            >
              {accent === color && (
                <div className="size-2.5 rounded-full bg-black/50" />
              )}
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <h3 className="mb-1 text-sm font-semibold tracking-tight">Create your own colour</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Choose a custom accent colour; it applies immediately.
        </p>
        <label
          className={cn(
            "inline-flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors",
            accent === "custom"
              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
              : "border-white/10 bg-black/20 hover:bg-white/5"
          )}
        >
          <input
            type="color"
            value={customAccent}
            onChange={(e) => setCustomAccent(e.target.value)}
            aria-label="Choose a custom accent colour"
            className="size-10 cursor-pointer rounded-lg border-0 bg-transparent p-0"
          />
          <span className="text-sm font-medium">Custom colour</span>
          <span className="font-mono text-xs text-muted-foreground">{customAccent.toUpperCase()}</span>
        </label>
      </GlassCard>

      <GlassCard className="p-5">
        <h3 className="text-sm font-semibold tracking-tight mb-1">Background Wallpaper</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Upload a custom image (Max 2MB). The glass panels will blur over it.
        </p>
        
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-foreground transition-colors hover:bg-white/10">
            <ImageIcon className="size-4" />
            Upload Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />
          </label>
          
          {bgImage && (
            <Button
              variant="outline"
              onClick={() => setBgImage(null)}
              className="border-white/10 bg-black/20 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-4 mr-2" />
              Remove
            </Button>
          )}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <h3 className="text-sm font-semibold tracking-tight mb-4">Surface Transparency</h3>
        
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium">Glass Opacity</label>
              <span className="font-mono text-xs text-muted-foreground">{glassOpacity}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={glassOpacity}
              onChange={(e) => setGlassOpacity(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium">Background Blur</label>
              <span className="font-mono text-xs text-muted-foreground">{glassBlur}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              value={glassBlur}
              onChange={(e) => setGlassBlur(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/5 flex justify-end">
          <Button variant="outline" onClick={reset} className="border-white/10 text-xs">
            Reset to Defaults
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}