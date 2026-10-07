import type { Word } from '@ebn/contracts';

/** ElevenLabs `alignment`: parallel per-character arrays, in the text as typed. */
export type Alignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

// "--" in the script is an ElevenLabs pause cue, not a word.
const PAUSE = /^-+$/;

/**
 * Groups characters into words, splitting on whitespace. A word starts when
 * its first character starts and ends when its last character ends.
 */
export function toWords(alignment: Alignment): Word[] {
  const {
    characters,
    character_start_times_seconds: starts,
    character_end_times_seconds: ends,
  } = alignment;
  const words: Word[] = [];
  let current: Word | null = null;

  for (const [i, char] of characters.entries()) {
    const start = starts[i];
    const end = ends[i];
    if (start === undefined || end === undefined) {
      throw new Error('Alignment arrays have different lengths');
    }
    if (/\s/.test(char)) {
      current = null;
      continue;
    }
    if (!current) {
      current = { text: '', start, end };
      words.push(current);
    }
    current.text += char;
    current.end = end;
  }

  return words.filter((word) => !PAUSE.test(word.text));
}
