import { useEffect, useState } from 'react';

import {
  changeClockSpeed,
  clockTime,
  pauseClock,
  playClock,
  seekClock,
  stoppedClock,
  type Clock,
} from '../lib/fake-clock';

// Re-render 20 times a second, not 60: plenty for a word highlight.
const FRAME_STEP_MS = 50;

// Slower first: learners slow down far more often than they speed up.
const SPEEDS = [1, 0.75, 0.5];

export type FakePlayer = {
  isPlaying: boolean;
  hasStarted: boolean;
  currentMs: number;
  durationMs: number;
  speed: number;
  toggle: () => void;
  playFrom: (ms: number) => void;
  nextSpeed: () => void;
};

export function useFakePlayer(durationMs: number): FakePlayer {
  const [clock, setClock] = useState<Clock>(stoppedClock);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    if (!clock.isPlaying) return;

    let frameId = requestAnimationFrame(function onFrame(time) {
      if (clockTime(clock, time, durationMs) >= durationMs) {
        setClock(pauseClock(clock, time, durationMs));
        return;
      }
      setNowMs(Math.floor(time / FRAME_STEP_MS) * FRAME_STEP_MS);
      frameId = requestAnimationFrame(onFrame);
    });

    return () => cancelAnimationFrame(frameId);
  }, [clock, durationMs]);

  function toggle() {
    const time = performance.now();
    setNowMs(time);
    setClock((current) =>
      current.isPlaying
        ? pauseClock(current, time, durationMs)
        : playClock(current, time, durationMs),
    );
  }

  function playFrom(ms: number) {
    const time = performance.now();
    setNowMs(time);
    setClock((current) => playClock(seekClock(current, ms, time, durationMs), time, durationMs));
  }

  function nextSpeed() {
    const time = performance.now();
    setNowMs(time);
    setClock((current) => {
      const nextIndex = (SPEEDS.indexOf(current.speed) + 1) % SPEEDS.length;
      return changeClockSpeed(current, SPEEDS[nextIndex] ?? 1, time, durationMs);
    });
  }

  return {
    isPlaying: clock.isPlaying,
    hasStarted: clock.isPlaying || clock.positionMs > 0,
    currentMs: clockTime(clock, nowMs, durationMs),
    durationMs,
    speed: clock.speed,
    toggle,
    playFrom,
    nextSpeed,
  };
}
