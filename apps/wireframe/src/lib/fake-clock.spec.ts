import { describe, expect, it } from 'vitest';

import { changeClockSpeed, clockTime, playClock, stoppedClock } from './fake-clock';

const durationMs = 60_000;

describe('changeClockSpeed', () => {
  it('keeps the time already played and runs slower from then on', () => {
    const playing = playClock(stoppedClock, 0, durationMs);
    const slowed = changeClockSpeed(playing, 0.5, 10_000, durationMs);

    expect(clockTime(slowed, 10_000, durationMs)).toBe(10_000);
    expect(clockTime(slowed, 14_000, durationMs)).toBe(12_000);
  });
});
