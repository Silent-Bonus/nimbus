export type AnchoredMeditationTimerState = {
  startedAt: number;
  endAt: number;
  completed: boolean;
  completionNotificationId?: string;
};

export const getElapsedSeconds = (
  state: Pick<AnchoredMeditationTimerState, "startedAt" | "endAt">,
  now = Date.now()
) => Math.max(0, Math.min(state.endAt - state.startedAt, now - state.startedAt)) / 1000;

export const getRemainingSeconds = (
  state: Pick<AnchoredMeditationTimerState, "endAt">,
  now = Date.now()
) => Math.max(0, state.endAt - now) / 1000;

export const isTimerComplete = (
  state: Pick<AnchoredMeditationTimerState, "endAt">,
  now = Date.now()
) => now >= state.endAt;
