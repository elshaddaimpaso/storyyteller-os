"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, Pause, RotateCcw, Save } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { createStudySession } from "@/lib/queries/study";

const MODES = {
  focus: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

type Mode = keyof typeof MODES;

export function StudyTimer() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>("focus");
  const [timeLeft, setTimeLeft] = useState(MODES.focus);
  const [isRunning, setIsRunning] = useState(false);
  
  // Tracking for the database
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [startTime, setStartTime] = useState<Date | null>(null);
  
  // Refs for accurate background timing
  const targetEndTimeRef = useRef<number | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRunning) {
      if (!targetEndTimeRef.current) {
        targetEndTimeRef.current = Date.now() + timeLeft * 1000;
      }

      interval = setInterval(() => {
        const now = Date.now();
        const diff = Math.max(0, Math.floor((targetEndTimeRef.current! - now) / 1000));
        
        setTimeLeft(diff);

        if (diff === 0) {
          // Defer state update to satisfy React 19
          setTimeout(() => setIsRunning(false), 0);
          targetEndTimeRef.current = null;
        }
      }, 500);
    } else {
      targetEndTimeRef.current = null;
    }

    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const saveMut = useMutation({
    mutationFn: createStudySession,
    onSuccess: (res) => {
      if (res.error) return alert(res.error);
      qc.invalidateQueries({ queryKey: ["study-sessions"] });
      // Reset
      setIsRunning(false);
      setTimeLeft(MODES[mode]);
      setSubject("");
      setTopic("");
      setStartTime(null);
      alert("Session saved to history!");
    },
  });

  const toggleTimer = () => {
    if (!isRunning && !startTime) {
      setStartTime(new Date());
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(MODES[mode]);
    setStartTime(null);
    targetEndTimeRef.current = null;
  };

  const handleModeChange = (newMode: Mode) => {
    if (isRunning) return;
    setMode(newMode);
    setTimeLeft(MODES[newMode]);
  };

  const saveSession = () => {
    if (!startTime) return;
    const end = new Date();
    const duration = Math.round((end.getTime() - startTime.getTime()) / 60000);
    
    if (duration < 1) {
      alert("Session must be at least 1 minute long to save.");
      return;
    }

    saveMut.mutate({
      subject: subject || "General Study",
      topic: topic || null,
      session_type: mode,
      start_time: startTime.toISOString(),
      end_time: end.toISOString(),
      duration_minutes: duration,
      status: "completed",
      notes: null,
    });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const progress = ((MODES[mode] - timeLeft) / MODES[mode]) * 100;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <GlassCard className="flex flex-col items-center p-6 md:p-10">
      {/* Mode Selector */}
      <div className="flex gap-2 mb-8 bg-black/20 p-1 rounded-xl">
        {(["focus", "short_break", "long_break"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => handleModeChange(m)}
            disabled={isRunning}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              mode === m 
                ? "bg-[var(--accent-primary)] text-black" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Circular Timer */}
      <div className="relative flex size-56 items-center justify-center">
        <svg className="absolute inset-0 size-full -rotate-90">
          <circle cx="112" cy="112" r={radius} className="stroke-white/5" strokeWidth="12" fill="transparent" />
          <circle
            cx="112" cy="112" r={radius}
            className="stroke-[var(--accent-primary)] transition-all duration-1000 ease-linear"
            strokeWidth="12" fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        
        <div className="flex flex-col items-center">
          <span className="font-mono text-5xl font-medium tabular-nums tracking-tight">
            {formatTime(timeLeft)}
          </span>
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground mt-2">
            {isRunning ? "Recording" : "Ready"}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-8 flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={resetTimer} className="rounded-full border-white/10 bg-black/20 size-12">
          <RotateCcw className="size-5" />
        </Button>
        <Button
          onClick={toggleTimer}
          className="size-16 rounded-full bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 shadow-[0_0_30px_-5px_var(--accent-primary)]"
        >
          {isRunning ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current ml-1" />}
        </Button>
        <Button 
          variant="outline" 
          size="icon" 
          onClick={saveSession}
          disabled={!startTime || isRunning || saveMut.isPending}
          className="rounded-full border-white/10 bg-black/20 size-12 text-accent-green hover:text-accent-green disabled:opacity-30"
          title="Save Session"
        >
          <Save className="size-5" />
        </Button>
      </div>

      {/* Optional Context Inputs */}
      <div className="mt-8 w-full max-w-sm space-y-3">
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g., Anatomy)"
          className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-center outline-none focus:border-[var(--accent-primary)]"
        />
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic (e.g., Upper Limb)"
          className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-center outline-none focus:border-[var(--accent-primary)]"
        />
      </div>
    </GlassCard>
  );
}