"use client";

import { useSyncExternalStore } from "react";

function getLocalGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function subscribeToLocalTime(onStoreChange: () => void): () => void {
  const interval = window.setInterval(onStoreChange, 60_000);
  return () => window.clearInterval(interval);
}

function getServerGreeting(): string {
  return "Welcome back";
}

export function CommandCentreGreeting({ name }: { name: string }) {
  const greeting = useSyncExternalStore(
    subscribeToLocalTime,
    getLocalGreeting,
    getServerGreeting
  );

  return (
    <h1 className="text-3xl font-semibold leading-tight tracking-tight">
      {greeting}, {name}.
    </h1>
  );
}
