import type { Word } from '@ebn/contracts';

// An estimate: the real wrapping happens in the Python renderer, where about 7 lines fit.
const MAX_BLOCK_CHARACTERS = 200;
// Advice only: a shorter screen flashes past before it can be read.
const MIN_SCREEN_SECONDS = 1;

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

// One screen of text in the video: the words up to and including a line break.
export type Screen = {
  // Index of the screen's first word in the episode, so clicks map back to the whole list.
  firstIndex: number;
  words: Word[];
  seconds: number;
  isTooLong: boolean;
  isVeryShort: boolean;
};

export function splitIntoScreens(words: Word[], lineBreaks: Set<number>): Screen[] {
  const screens: Screen[] = [];
  let firstIndex = 0;
  let startSeconds: number | null = null;

  words.forEach((word, index) => {
    startSeconds ??= word.start;
    const isLastWord = index === words.length - 1;
    if (!lineBreaks.has(index) && !isLastWord) return;

    const screenWords = words.slice(firstIndex, index + 1);
    // + 1 for the space after each word.
    const characters = screenWords.reduce(
      (total, screenWord) => total + screenWord.text.length + 1,
      0,
    );
    // Rounded to the tenth shown on the page, so 0.96 can't show as "1.0s" and still be very short.
    const seconds = Math.round((word.end - startSeconds) * 10) / 10;
    screens.push({
      firstIndex,
      words: screenWords,
      seconds,
      isTooLong: characters > MAX_BLOCK_CHARACTERS,
      isVeryShort: seconds < MIN_SCREEN_SECONDS,
    });
    firstIndex = index + 1;
    startSeconds = null;
  });

  return screens;
}

export function countLongBlocks(words: Word[], lineBreaks: Set<number>) {
  return splitIntoScreens(words, lineBreaks).filter((screen) => screen.isTooLong).length;
}
