import type { Word } from '@ebn/contracts';

// The last word to have started, so a word stays lit through the pause after it. The video uses
// the same rule (apps/renderer/renderer/timeline.py), so the page and the video agree.
// Null before the first word. Binary search, because the words are sorted by start time.
export function spokenWordIndex(words: Word[], seconds: number): number | null {
  let low = 0;
  let high = words.length - 1;
  let lastStarted: number | null = null;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    // Always inside the list: low and high never pass its ends.
    const middleWord = words[middle]!;

    if (middleWord.start <= seconds) {
      lastStarted = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return lastStarted;
}
