"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, Pause, RotateCcw, Save, Settings2 } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { db, type LocalStudySession } from "@/lib/local-db/db";
import { syncNow } from "@/lib/local-db/sync";
import type {
  StudyCourseOption,
  StudyTopicOption,
} from "@/lib/queries/study";
import {
  DEFAULT_STUDY_TIMER_DURATIONS,
  MAX_STUDY_TIMER_DURATION_MINUTES,
  STUDY_TIMER_SETTINGS_EVENT,
  STUDY_TIMER_SETTINGS_KEY,
  STUDY_TIMER_SETTINGS_UNAVAILABLE,
  isValidStudyTimerDurations,
  parseStudyTimerDurations,
  type StudyTimerMode,
} from "@/lib/study-timer-settings";
import { useStudyTimer } from "@/stores/study-timer";

const MODE_LABELS: Record<StudyTimerMode, string> = {
  focus: "Study",
  short_break: "Break",
  long_break: "Long break",
};

function subscribeToTimerSettings(onChange: () => void) {
  window.addEventListener(STUDY_TIMER_SETTINGS_EVENT, onChange);
  return () => window.removeEventListener(STUDY_TIMER_SETTINGS_EVENT, onChange);
}

function getTimerSettingsSnapshot() {
  try {
    return window.localStorage.getItem(STUDY_TIMER_SETTINGS_KEY);
  } catch {
    return STUDY_TIMER_SETTINGS_UNAVAILABLE;
  }
}

function getSavedStudyContext() {
  if (typeof window === "undefined") {
    return { courseId: "", topicId: "", subject: "", topic: "" };
  }
  try {
    const saved = window.localStorage.getItem("story-os-last-study-context");
    return saved
      ? (JSON.parse(saved) as {
          courseId?: string;
          topicId?: string;
          subject?: string;
          topic?: string;
        })
      : { courseId: "", topicId: "", subject: "", topic: "" };
  } catch {
    return { courseId: "", topicId: "", subject: "", topic: "" };
  }
}

export function StudyTimer({
  userId,
  courses,
  topics,
  initialCourseId,
  initialTopicId,
}: {
  userId: string;
  courses: StudyCourseOption[];
  topics: StudyTopicOption[];
  initialCourseId?: string;
  initialTopicId?: string;
}) {
  const qc = useQueryClient();
  const mode = useStudyTimer((state) => state.mode);
  const durations = useStudyTimer((state) => state.durations);
  const timeLeft = useStudyTimer((state) => state.remainingSeconds);
  const isRunning = useStudyTimer((state) => state.isRunning);
  const startedAt = useStudyTimer((state) => state.startedAt);
  const setTimerMode = useStudyTimer((state) => state.setMode);
  const setTimerDurations = useStudyTimer((state) => state.setDurations);
  const startTimer = useStudyTimer((state) => state.start);
  const pauseTimer = useStudyTimer((state) => state.pause);
  const tickTimer = useStudyTimer((state) => state.tick);
  const resetTimer = useStudyTimer((state) => state.reset);
  const savedSettings = useSyncExternalStore(
    subscribeToTimerSettings,
    getTimerSettingsSnapshot,
    () => null
  );
  const parsedSettings = parseStudyTimerDurations(savedSettings);
  const [durationDraft, setDurationDraft] = useState<Record<StudyTimerMode, string>>({
    focus: String(DEFAULT_STUDY_TIMER_DURATIONS.focus),
    short_break: String(DEFAULT_STUDY_TIMER_DURATIONS.short_break),
    long_break: String(DEFAULT_STUDY_TIMER_DURATIONS.long_break),
  });
  const [showSettings, setShowSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  // Tracking for the database
  const [initialContext] = useState(() => {
    const saved = getSavedStudyContext();
    const courseId = initialCourseId || saved.courseId || "";
    const topicId = initialTopicId
      ? topics.find((item) => item.id === initialTopicId && item.course_id === courseId)?.id ?? ""
      : saved.courseId === courseId
        ? saved.topicId ?? ""
        : "";
    return {
      ...saved,
      courseId,
      topicId,
    };
  });
  const [subject, setSubject] = useState(initialContext.subject ?? "");
  const [topic, setTopic] = useState(initialContext.topic ?? "");
  const [courseId, setCourseId] = useState(initialContext.courseId ?? "");
  const [topicId, setTopicId] = useState(initialContext.topicId ?? "");
  const [notes, setNotes] = useState("");
  const [learningState, setLearningState] = useState<"understood" | "partial" | "review">("understood");
  const selectedCourse = courses.find((course) => course.id === courseId);
  const selectedTopic = topics.find((item) => item.id === topicId);
  const availableTopics = topics.filter((item) => item.course_id === courseId);
  
  useEffect(() => {
    const savedDurations = parseStudyTimerDurations(savedSettings).durations;
    setTimerDurations(savedDurations ?? DEFAULT_STUDY_TIMER_DURATIONS);
  }, [savedSettings, setTimerDurations]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(tickTimer, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, tickTimer]);

  useEffect(() =>
    useStudyTimer.subscribe((state) => {
      try {
        window.localStorage.setItem(
          "story-os-study-timer",
          JSON.stringify({
            mode: state.mode,
            durations: state.durations,
            remainingSeconds: state.remainingSeconds,
            isRunning: state.isRunning,
            startedAt: state.startedAt,
            endsAt: state.endsAt,
          })
        );
      } catch {
        // Timer persistence is optional on restricted devices.
      }
    })
  , []);

  const saveMut = useMutation({
    mutationFn: async (input: {
      subject: string;
      topic: string | null;
      course_id: string | null;
      topic_id: string | null;
      session_type: StudyTimerMode;
      start_time: string;
      end_time: string;
      duration_minutes: number;
      status: string;
      notes: string | null;
    }) => {
      const now = new Date().toISOString();
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const session: LocalStudySession = {
        id,
        user_id: userId,
        ...input,
        created_at: now,
        _sync_status: "pending",
      };
      await db.transaction("rw", db.study_sessions, db.sync_queue, async () => {
        await db.study_sessions.put(session);
        await db.sync_queue.add({
          type: "CREATE",
          table: "study_sessions",
          payload: session,
          timestamp: Date.now(),
          status: "pending",
          attempts: 0,
          uploaded_version: now,
        });
      });
      syncNow(userId).catch((error) =>
        console.error("Could not synchronize study session:", error)
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["study-sessions"] });
      resetTimer();
      setSubject("");
      setTopic("");
      setCourseId("");
      setTopicId("");
      setSaveMessage("Session saved locally. Synchronization will retry in the background.");
      setNotes("");
      setLearningState("understood");
    },
  });

  const toggleTimer = () => {
    if (isRunning) pauseTimer();
    else startTimer();
  };

  const handleModeChange = (newMode: StudyTimerMode) => {
    if (isRunning) return;
    setTimerMode(newMode);
  };

  const openSettings = () => {
    setDurationDraft({
      focus: String(durations.focus),
      short_break: String(durations.short_break),
      long_break: String(durations.long_break),
    });
    setSettingsError(null);
    setShowSettings((show) => !show);
  };

  const saveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const nextDurations = {
      focus: Number(durationDraft.focus),
      short_break: Number(durationDraft.short_break),
      long_break: Number(durationDraft.long_break),
    };

    if (!isValidStudyTimerDurations(nextDurations)) {
      setSettingsError(`Enter whole-number durations between 1 and ${MAX_STUDY_TIMER_DURATION_MINUTES} minutes.`);
      return;
    }

    try {
      window.localStorage.setItem(STUDY_TIMER_SETTINGS_KEY, JSON.stringify(nextDurations));
      window.dispatchEvent(new Event(STUDY_TIMER_SETTINGS_EVENT));
      setTimerDurations(nextDurations);
      resetTimer();
      setSettingsError(null);
      setShowSettings(false);
    } catch (error) {
      console.error("Could not save study timer durations:", error);
      setSettingsError("Could not save timer durations on this device. Your previous times are unchanged.");
    }
  };

  const saveSession = () => {
    if (!startedAt) return;
    const startTime = new Date(startedAt);
    const end = new Date();
    const duration = Math.round((end.getTime() - startTime.getTime()) / 60000);
    
    if (duration < 1) {
      setSaveMessage("Session must be at least 1 minute long to save.");
      return;
    }

    saveMut.mutate({
      subject: selectedCourse?.title || subject || "General Study",
      topic: selectedTopic?.title || topic || null,
      course_id: courseId || null,
      topic_id: topicId || null,
      session_type: mode,
      start_time: startTime.toISOString(),
      end_time: end.toISOString(),
      duration_minutes: duration,
      status: "completed",
      notes: notes.trim()
        ? `${learningState === "understood" ? "Understood" : learningState === "partial" ? "Partially understood" : "Needs review"}\n${notes.trim()}`
        : null,
    });
    try {
      window.localStorage.setItem(
        "story-os-last-study-context",
        JSON.stringify({ courseId, topicId, subject, topic })
      );
    } catch {
      // Session saving should still succeed when preferences cannot be stored.
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const currentDuration = durations[mode] * 60;
  const progress = ((currentDuration - timeLeft) / currentDuration) * 100;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <GlassCard className="flex flex-col items-center p-6 md:p-10">
      <div className="mb-6 flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 rounded-xl bg-black/20 p-1">
          {(["focus", "short_break", "long_break"] as StudyTimerMode[]).map((m) => (
            <button
              key={m}
              onClick={() => handleModeChange(m)}
              disabled={isRunning}
              className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
                mode === m
                  ? "bg-[var(--accent-primary)] text-black"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={openSettings}
          disabled={isRunning}
          aria-expanded={showSettings}
        >
          <Settings2 className="size-4" />
          Timer settings
        </Button>
      </div>

      {showSettings && (
        <form onSubmit={saveSettings} className="mb-6 w-full max-w-xl rounded-xl border border-white/10 bg-black/20 p-4">
          <h2 className="mb-3 text-sm font-medium">Timer durations (minutes)</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {(["focus", "short_break", "long_break"] as StudyTimerMode[]).map((timerMode) => (
              <label key={timerMode} className="text-xs text-muted-foreground">
                {MODE_LABELS[timerMode]}
                <input
                  required
                  type="number"
                  min={1}
                  max={MAX_STUDY_TIMER_DURATION_MINUTES}
                  step={1}
                  value={durationDraft[timerMode]}
                  onChange={(e) =>
                    setDurationDraft((draft) => ({
                      ...draft,
                      [timerMode]: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
            ))}
          </div>
          {(settingsError ?? parsedSettings.error) && (
            <p role="alert" className="mt-3 text-xs text-destructive">
              {settingsError ?? parsedSettings.error}
            </p>
          )}

          {mode === "focus" && timeLeft === 0 && startedAt && (
            <div className="mb-4 flex w-full max-w-xl items-center justify-between gap-3 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-4 py-3">
              <p className="text-xs text-foreground">Focus interval complete. Save this session or start a break.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleModeChange("short_break")}
              >
                Start break
              </Button>
            </div>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={openSettings}>Cancel</Button>
            <Button type="submit">Save times</Button>
          </div>
        </form>
      )}

      {saveMessage && (
        <p role="status" className="mb-4 w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-xs text-muted-foreground">
          {saveMessage}
        </p>
      )}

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
          disabled={showSettings}
          className="size-16 rounded-full bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90 shadow-[0_0_30px_-5px_var(--accent-primary)]"
        >
          {isRunning ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current ml-1" />}
        </Button>
        <Button 
          variant="outline" 
          size="icon" 
          onClick={saveSession}
          disabled={!startedAt || isRunning || saveMut.isPending}
          className="rounded-full border-white/10 bg-black/20 size-12 text-accent-green hover:text-accent-green disabled:opacity-30"
          title="Save Session"
        >
          <Save className="size-5" />
        </Button>
      </div>

      {/* Optional Context Inputs */}
      <div className="mt-8 w-full max-w-sm space-y-3">
        <select
          value={courseId}
          onChange={(event) => {
            setCourseId(event.target.value);
            setTopicId("");
          }}
          aria-label="Link study session to a course"
          className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-foreground"
        >
          <option value="">No course (use free-text subject)</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.code ? `${course.code} · ` : ""}{course.title}
            </option>
          ))}
        </select>
        <select
          value={topicId}
          onChange={(event) => setTopicId(event.target.value)}
          disabled={!courseId || availableTopics.length === 0}
          aria-label="Link study session to a topic"
          className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-foreground disabled:opacity-50"
        >
          <option value="">
            {courseId ? "No topic (optional)" : "Choose a course to select a topic"}
          </option>
          {availableTopics.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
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
        <div className="grid grid-cols-3 gap-2" aria-label="Learning confidence">
          {([
            ["understood", "Understood"],
            ["partial", "Partial"],
            ["review", "Review"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setLearningState(value)}
              className={`rounded-lg border px-2 py-2 text-xs transition-colors ${
                learningState === value
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "border-white/10 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Session notes or questions..."
          rows={3}
          maxLength={2000}
          className="w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-[var(--accent-primary)]"
        />
      </div>
    </GlassCard>
  );
}