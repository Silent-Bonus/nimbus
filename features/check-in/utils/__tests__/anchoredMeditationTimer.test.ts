import {
  getElapsedSeconds,
  getRemainingSeconds,
  isTimerComplete,
} from "../anchoredMeditationTimer";

describe("anchoredMeditationTimer", () => {
  const state = { startedAt: 10_000, endAt: 70_000 };

  it("derives elapsed time from the deadline instead of interval ticks", () => {
    expect(getElapsedSeconds(state, 40_000)).toBe(30);
    expect(getElapsedSeconds(state, 100_000)).toBe(60);
  });

  it("reports remaining time and completion", () => {
    expect(getRemainingSeconds(state, 40_000)).toBe(30);
    expect(isTimerComplete(state, 70_000)).toBe(true);
  });
});
