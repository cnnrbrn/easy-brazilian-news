export type TimedWord = { startMs: number; endMs: number };

// The word being spoken at timeMs: the last word that has started, so the highlight holds
// through the pauses between words. -1 before the first word.
// Binary search, since it runs on every frame over hundreds of words.
export function wordIndexAt(words: readonly TimedWord[], timeMs: number): number {
  let low = 0;
  let high = words.length - 1;
  let found = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const word = words[middle];
    if (word === undefined) break;

    if (word.startMs <= timeMs) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return found;
}
