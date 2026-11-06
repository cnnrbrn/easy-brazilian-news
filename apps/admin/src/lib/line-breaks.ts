import type { Word } from '@ebn/contracts';

// An estimate: the real wrapping happens in the Python renderer, where about 7 lines fit.
const MAX_BLOCK_CHARACTERS = 200;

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

export function countLongBlocks(words: Word[], lineBreaks: Set<number>) {
  let longBlocks = 0;
  let characters = 0;

  words.forEach((word, index) => {
    characters += word.text.length + 1; // + 1 for the space after the word

    const isLastWord = index === words.length - 1;
    if (lineBreaks.has(index) || isLastWord) {
      if (characters > MAX_BLOCK_CHARACTERS) longBlocks++;
      characters = 0;
    }
  });

  return longBlocks;
}
