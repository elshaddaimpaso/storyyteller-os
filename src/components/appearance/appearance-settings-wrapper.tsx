"use client";

import dynamic from "next/dynamic";
import { GlassCard } from "@/components/ui/glass-card";

const AppearanceSettings = dynamic(
  () => import("./appearance-settings").then((mod) => mod.AppearanceSettings),
  { 
    ssr: false,
    loading: () => (
      <GlassCard className="p-10 text-center">
        <p className="text-sm text-muted-foreground">Loading environment settings...</p>
      </GlassCard>
    )
  }
);

export function AppearanceSettingsWrapper() {
  return <AppearanceSettings />;
}