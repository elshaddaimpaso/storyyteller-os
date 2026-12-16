"use client";

import { useEffect } from "react";
import { Play, Pause, RotateCcw, Focus } from "lucide-react";
import { DashboardWidgetCard } from "./dashboard-widget-card";
import { Button } from "./button";
import { useStudyTimer } from "@/stores/study-timer";
import {
  DEFAULT_STUDY_TIMER_DURATIONS,
  STUDY_TIMER_SETTINGS_EVENT,
  STUDY_TIMER_SETTINGS_KEY,
  STUDY_TIMER_SETTINGS_UNAVAILABLE,
  parseStudyTimerDurations,
} from "@/lib/study-timer-settings";

export function FocusWidget() {
  const mode = useStudyTimer((state) => state.mode);
  const durations = useStudyTimer((state) => state.durations);
  const timeLeft = useStudyTimer((state) => state.remainingSeconds);
  const isRunning = useStudyTimer((state) => state.isRunning);
  const startTimer = useStudyTimer((state) => state.start);
  const pauseTimer = useStudyTimer((state) => state.pause);
  const resetTimer = useStudyTimer((state) => state.reset);
  const tickTimer = useStudyTimer((state) => state.tick);
  const totalTime = durations[mode] * 60;

  useEffect(() => {
    const syncSavedDurations = () => {
      let savedSettings: string | null;
      try {
        savedSettings = window.localStorage.getItem(STUDY_TIMER_SETTINGS_KEY);
      } catch {
        savedSettings = STUDY_TIMER_SETTINGS_UNAVAILABLE;
      }
      const { durations: savedDurations } =
        parseStudyTimerDurations(savedSettings);
      useStudyTimer
        .getState()
        .setDurations(savedDurations ?? DEFAULT_STUDY_TIMER_DURATIONS);
    };

    syncSavedDurations();
    window.addEventListener(STUDY_TIMER_SETTINGS_EVENT, syncSavedDurations);
    return () =>
      window.removeEventListener(STUDY_TIMER_SETTINGS_EVENT, syncSavedDurations);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(tickTimer, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, tickTimer]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  
  // Circle math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <DashboardWidgetCard
      widgetId="focus-timer"
      className="flex min-w-0 flex-row items-center justify-evenly gap-1 p-1 sm:p-2 md:aspect-square md:flex-col md:justify-center md:gap-0 md:p-4"
    >
      <div className="relative flex size-20 shrink-0 items-center justify-center md:size-36">
        {/* SVG Ring */}
        <svg viewBox="0 0 160 160" className="absolute inset-0 size-full -rotate-90">
          {/* Track */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            className="stroke-white/5"
            strokeWidth="8"
            fill="transparent"
          />
          {/* Progress */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            className="stroke-[var(--accent-primary)] transition-all duration-1000 ease-linear"
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        
        {/* Time Display */}
        <div className="flex flex-col items-center">
          <span className="font-mono text-lg font-medium tabular-nums tracking-tight md:text-3xl">
            {formatTime(timeLeft)}
          </span>
          <span className="mt-1 text-[9px] font-medium uppercase tracking-widest text-muted-foreground md:text-[10px]">
            {mode === "focus" ? "Focus" : mode === "short_break" ? "Break" : "Long break"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 md:mt-4 md:gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={resetTimer}
          className="rounded-full border-white/10 bg-black/20"
          aria-label="Reset shared study timer"
        >
          <RotateCcw className="size-4" />
        </Button>
        <Button
          onClick={() => (isRunning ? pauseTimer() : startTimer())}
          className="size-10 rounded-full bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 md:size-12"
          aria-label={isRunning ? "Pause shared study timer" : "Start shared study timer"}
        >
          {isRunning ? (
            <Pause className="size-5 fill-current" />
          ) : (
            <Play className="size-5 fill-current ml-1" />
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full border-white/10 bg-black/20"
          title="Start Deep Work"
        >
          <Focus className="size-4" />
        </Button>
      </div>
    </DashboardWidgetCard>
  );
}