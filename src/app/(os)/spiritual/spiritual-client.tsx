"use client";

import { useState } from "react";
import type {
  ScriptureBookmark,
  Prayer,
  SpiritualReflection,
} from "@/lib/schemas/spiritual";
import { BookmarksTab } from "./bookmarks-tab";
import { PrayersTab } from "./prayers-tab";
import { ReflectionsTab } from "./reflections-tab";

type Tab = "bookmarks" | "prayers" | "reflections";

export function SpiritualClient({
  today,
  initialBookmarks,
  initialPrayers,
  initialReflections,
}: {
  today: string;
  initialBookmarks: ScriptureBookmark[];
  initialPrayers: Prayer[];
  initialReflections: SpiritualReflection[];
}) {
  const [tab, setTab] = useState<Tab>("bookmarks");

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Spiritual</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A quiet place for Scripture, prayer and reflection.
        </p>
      </div>

      <div className="flex gap-1 border-b">
        {(
          [
            ["bookmarks", "Scripture"],
            ["prayers", "Prayers"],
            ["reflections", "Reflections"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
              tab === key
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "bookmarks" && (
        <BookmarksTab initialBookmarks={initialBookmarks} />
      )}
      {tab === "prayers" && <PrayersTab initialPrayers={initialPrayers} />}
      {tab === "reflections" && (
        <ReflectionsTab
          today={today}
          initialReflections={initialReflections}
        />
      )}
    </div>
  );
}