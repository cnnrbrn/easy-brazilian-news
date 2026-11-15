import { describe, expect, it } from 'vitest';

import { clockTime, pauseClock, playClock, seekClock, stoppedClock } from './fake-clock';
import { wordIndexAt } from './word-timing';

// Three words with a gap between the second and third.
const words = [
  { startMs: 1000, endMs: 1400 },
  { startMs: 1500, endMs: 2000 },
  { startMs: 2600, endMs: 3000 },
];
const durationMs = 4000;

describe('wordIndexAt', () => {
  it('returns -1 before the first word', () => {
    expect(wordIndexAt(words, 0)).toBe(-1);
    expect(wordIndexAt(words, 999)).toBe(-1);
  });

  it('returns a word from the moment it starts', () => {
    expect(wordIndexAt(words, 1000)).toBe(0);
    expect(wordIndexAt(words, 1500)).toBe(1);
  });

  it('keeps the last word through a gap and after the end', () => {
    expect(wordIndexAt(words, 2300)).toBe(1);
    expect(wordIndexAt(words, 9000)).toBe(2);
  });

  it('returns -1 for no words', () => {
    expect(wordIndexAt([], 1000)).toBe(-1);
  });
});

describe('the highlighted word with the fake clock', () => {
  function wordAt(clock: typeof stoppedClock, nowMs: number) {
    return wordIndexAt(words, clockTime(clock, nowMs, durationMs));
  }

  it('moves on while playing', () => {
    const playing = playClock(stoppedClock, 10_000, durationMs);

    expect(wordAt(playing, 11_200)).toBe(0);
    expect(wordAt(playing, 12_700)).toBe(2);
  });

  it('stays on the same word while paused, however long the pause', () => {
    const playing = playClock(stoppedClock, 10_000, durationMs);
    const paused = pauseClock(playing, 11_600, durationMs);

    expect(wordAt(paused, 11_600)).toBe(1);
    expect(wordAt(paused, 99_000)).toBe(1);
  });

  it('carries on from the paused word, not from the wall clock', () => {
    const paused = pauseClock(playClock(stoppedClock, 10_000, durationMs), 11_600, durationMs);
    const resumed = playClock(paused, 50_000, durationMs);

    expect(wordAt(resumed, 50_000)).toBe(1);
    expect(wordAt(resumed, 51_000)).toBe(2);
  });

  it('starts at the chosen word after "Play from here", then moves on', () => {
    const playing = playClock(stoppedClock, 10_000, durationMs);
    const jumped = seekClock(playing, 2600, 10_500, durationMs);

    expect(wordAt(jumped, 10_500)).toBe(2);
    expect(clockTime(jumped, 10_900, durationMs)).toBe(3000);
  });

  it('can jump backwards while paused and stays paused', () => {
    const paused = pauseClock(playClock(stoppedClock, 10_000, durationMs), 12_700, durationMs);
    const jumped = seekClock(paused, 1000, 20_000, durationMs);

    expect(jumped.isPlaying).toBe(false);
    expect(wordAt(jumped, 25_000)).toBe(0);
  });

  it('stops at the end and plays again from the start', () => {
    const playing = playClock(stoppedClock, 10_000, durationMs);
    expect(clockTime(playing, 20_000, durationMs)).toBe(durationMs);

    const ended = pauseClock(playing, 20_000, durationMs);
    const replayed = playClock(ended, 30_000, durationMs);
    expect(wordAt(replayed, 30_000)).toBe(-1);
  });
});
