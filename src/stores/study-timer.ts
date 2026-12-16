import { create } from "zustand";
import {
  DEFAULT_STUDY_TIMER_DURATIONS,
  type StudyTimerDurations,
  type StudyTimerMode,
} from "@/lib/study-timer-settings";

type StudyTimerState = {
  mode: StudyTimerMode;
  durations: StudyTimerDurations;
  remainingSeconds: number;
  isRunning: boolean;
  startedAt: string | null;
  endsAt: number | null;
  setMode: (mode: StudyTimerMode) => void;
  setDurations: (durations: StudyTimerDurations) => void;
  start: () => void;
  pause: () => void;
  tick: () => void;
  reset: () => void;
};

function remainingAt(endsAt: number): number {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

export const useStudyTimer = create<StudyTimerState>((set) => ({
  mode: "focus",
  durations: { ...DEFAULT_STUDY_TIMER_DURATIONS },
  remainingSeconds: DEFAULT_STUDY_TIMER_DURATIONS.focus * 60,
  isRunning: false,
  startedAt: null,
  endsAt: null,
  setMode: (mode) =>
    set((state) => {
      if (state.isRunning) return state;
      return {
        mode,
        remainingSeconds: state.durations[mode] * 60,
        startedAt: null,
        endsAt: null,
      };
    }),
  setDurations: (durations) =>
    set((state) => ({
      durations,
      ...(!state.isRunning && !state.startedAt
        ? { remainingSeconds: durations[state.mode] * 60 }
        : {}),
    })),
  start: () =>
    set((state) => {
      if (state.isRunning || state.remainingSeconds <= 0) return state;
      const now = Date.now();
      return {
        isRunning: true,
        startedAt: state.startedAt ?? new Date(now).toISOString(),
        endsAt: now + state.remainingSeconds * 1000,
      };
    }),
  pause: () =>
    set((state) => {
      if (!state.isRunning || state.endsAt === null) return state;
      return {
        isRunning: false,
        remainingSeconds: remainingAt(state.endsAt),
        endsAt: null,
      };
    }),
  tick: () =>
    set((state) => {
      if (!state.isRunning || state.endsAt === null) return state;
      const remainingSeconds = remainingAt(state.endsAt);
      return remainingSeconds > 0
        ? { remainingSeconds }
        : { remainingSeconds: 0, isRunning: false, endsAt: null };
    }),
  reset: () =>
    set((state) => ({
      isRunning: false,
      remainingSeconds: state.durations[state.mode] * 60,
      startedAt: null,
      endsAt: null,
    })),
}));
