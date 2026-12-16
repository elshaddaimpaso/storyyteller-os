export const DEFAULT_STUDY_TIMER_DURATIONS = {
  focus: 25,
  short_break: 5,
  long_break: 15,
} as const;

export type StudyTimerMode = keyof typeof DEFAULT_STUDY_TIMER_DURATIONS;
export type StudyTimerDurations = Record<StudyTimerMode, number>;

export const STUDY_TIMER_SETTINGS_KEY = "story-os-study-timer-durations";
export const STUDY_TIMER_SETTINGS_EVENT = "story-os:study-timer-settings-changed";
export const STUDY_TIMER_SETTINGS_UNAVAILABLE =
  "__timer-settings-storage-unavailable__";
export const MAX_STUDY_TIMER_DURATION_MINUTES = 1440;

export function isValidStudyTimerDurations(
  value: unknown
): value is StudyTimerDurations {
  if (typeof value !== "object" || value === null) return false;

  return (
    "focus" in value &&
    "short_break" in value &&
    "long_break" in value &&
    [value.focus, value.short_break, value.long_break].every(
      (minutes) =>
        typeof minutes === "number" &&
        Number.isInteger(minutes) &&
        minutes >= 1 &&
        minutes <= MAX_STUDY_TIMER_DURATION_MINUTES
    )
  );
}

export function parseStudyTimerDurations(saved: string | null): {
  durations: StudyTimerDurations | null;
  error: string | null;
} {
  if (!saved) return { durations: null, error: null };
  if (saved === STUDY_TIMER_SETTINGS_UNAVAILABLE) {
    return {
      durations: null,
      error: "Timer settings storage is unavailable. Default times are being used.",
    };
  }
  try {
    const parsed: unknown = JSON.parse(saved);
    if (isValidStudyTimerDurations(parsed)) {
      return { durations: parsed, error: null };
    }
    return {
      durations: null,
      error: "Saved timer durations are invalid. Default times are being used.",
    };
  } catch {
    return {
      durations: null,
      error: "Saved timer durations could not be read. Default times are being used.",
    };
  }
}
