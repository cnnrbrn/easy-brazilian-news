// The fake video's clock. Time comes from the wall clock, not from adding up frames, so it
// stays right when the browser slows down or skips animation frames (a background tab).
export type Clock = {
  isPlaying: boolean;
  // Video time at the last play, pause, jump or speed change.
  positionMs: number;
  // Wall-clock time of that moment. Only used while playing.
  startedAtMs: number;
  // Playback speed: 0.5 means half a second of video per second.
  speed: number;
};

export const stoppedClock: Clock = { isPlaying: false, positionMs: 0, startedAtMs: 0, speed: 1 };

export function clockTime(clock: Clock, nowMs: number, durationMs: number): number {
  if (!clock.isPlaying) return clock.positionMs;

  const elapsedMs = Math.max(0, nowMs - clock.startedAtMs);
  return Math.min(clock.positionMs + elapsedMs * clock.speed, durationMs);
}

export function playClock(clock: Clock, nowMs: number, durationMs: number): Clock {
  if (clock.isPlaying) return clock;

  // Playing at the end starts again, like a real video.
  const positionMs = clock.positionMs >= durationMs ? 0 : clock.positionMs;
  return { ...clock, isPlaying: true, positionMs, startedAtMs: nowMs };
}

export function pauseClock(clock: Clock, nowMs: number, durationMs: number): Clock {
  return {
    ...clock,
    isPlaying: false,
    positionMs: clockTime(clock, nowMs, durationMs),
    startedAtMs: 0,
  };
}

// Keeps playing or paused, whichever it was.
export function seekClock(clock: Clock, toMs: number, nowMs: number, durationMs: number): Clock {
  const positionMs = Math.min(Math.max(toMs, 0), durationMs);
  return { ...clock, positionMs, startedAtMs: nowMs };
}

// The time played so far keeps the old speed; only what comes after uses the new one.
export function changeClockSpeed(
  clock: Clock,
  speed: number,
  nowMs: number,
  durationMs: number,
): Clock {
  const positionMs = clockTime(clock, nowMs, durationMs);
  return { ...clock, positionMs, startedAtMs: nowMs, speed };
}
