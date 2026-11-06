import type { Word } from '@ebn/contracts';

export function savedBreaks(words: Word[]) {
  const breaks = new Set<number>();
  words.forEach((word, index) => {
    if (word.lineBreak) breaks.add(index);
  });
  return breaks;
}

export function breaksAreDifferent(current: Set<number>, saved: Set<number>) {
  if (current.size !== saved.size) return true;
  for (const index of current) {
    if (!saved.has(index)) return true;
  }
  return false;
}
