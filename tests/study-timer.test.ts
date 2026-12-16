import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_STUDY_TIMER_DURATIONS,
} from "../src/lib/study-timer-settings";
import { useStudyTimer } from "../src/stores/study-timer";

describe("shared study timer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T10:00:00.000Z"));
    useStudyTimer.setState({
      mode: "focus",
      durations: { ...DEFAULT_STUDY_TIMER_DURATIONS },
      remainingSeconds: 25 * 60,
      isRunning: false,
      startedAt: null,
      endsAt: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shares the active countdown and start time across timer controls", () => {
    const timer = useStudyTimer.getState();
    timer.start();

    vi.advanceTimersByTime(10_000);
    useStudyTimer.getState().tick();

    expect(useStudyTimer.getState()).toMatchObject({
      isRunning: true,
      remainingSeconds: 25 * 60 - 10,
      startedAt: "2026-12-16T10:00:00.000Z",
    });
  });

  it("preserves remaining time when paused and resets to the selected duration", () => {
    useStudyTimer.getState().start();
    vi.advanceTimersByTime(10_000);
    useStudyTimer.getState().pause();

    expect(useStudyTimer.getState()).toMatchObject({
      isRunning: false,
      remainingSeconds: 25 * 60 - 10,
      startedAt: "2026-12-16T10:00:00.000Z",
    });

    useStudyTimer.getState().setMode("short_break");
    expect(useStudyTimer.getState()).toMatchObject({
      mode: "short_break",
      remainingSeconds: 5 * 60,
      startedAt: null,
    });
  });
});
