"use client";

import { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Focus } from "lucide-react";
import { DashboardWidgetCard } from "./dashboard-widget-card";
import { Button } from "./button";

export function FocusWidget() {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 mins
  const [isRunning, setIsRunning] = useState(false);
  const totalTime = 25 * 60;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0 && isRunning) {
      // Defer the state update to avoid the React 19 lint error
      const id = setTimeout(() => setIsRunning(false), 0);
      return () => clearTimeout(id);
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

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
      className="flex h-full flex-col items-center justify-center p-6 md:p-8"
    >
      <div className="relative flex size-40 items-center justify-center">
        {/* SVG Ring */}
        <svg className="absolute inset-0 size-full -rotate-90">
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
          <span className="font-mono text-3xl font-medium tabular-nums tracking-tight">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground mt-1">
            Focus
          </span>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => {
            setTimeLeft(totalTime);
            setIsRunning(false);
          }}
          className="rounded-full border-white/10 bg-black/20"
        >
          <RotateCcw className="size-4" />
        </Button>
        <Button
          onClick={() => setIsRunning(!isRunning)}
          className="size-12 rounded-full bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90"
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