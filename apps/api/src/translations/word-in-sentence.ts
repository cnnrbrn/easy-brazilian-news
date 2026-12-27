import type { Word } from '@ebn/contracts';

// `wordPosition` tells apart two uses of the same word in one sentence.
export type WordInSentence = { word: string; sentence: string; wordPosition: number };

// A closing quote or bracket can follow the full stop: «Vamos.» still ends the sentence.
const SENTENCE_END = /[.?!…]["'”’»)\]]*$/;

function endsSentence(words: Word[], index: number) {
  const word = words[index];
  const nextWord = words[index + 1];
  if (!word || !nextWord) return true;

  // Titles have no full stop, so a title also ends where the body text starts.
  const titleStartsOrEnds = word.title !== nextWord.title;
  return SENTENCE_END.test(word.text) || titleStartsOrEnds;
}

/** The word at this position in the transcript and its sentence, or null if there is no such word. */
export function findWordInSentence(
  words: Word[],
  transcriptPosition: number,
): WordInSentence | null {
  const clickedWord = words[transcriptPosition];
  if (!clickedWord) return null;

  let first = transcriptPosition;
  while (first > 0 && !endsSentence(words, first - 1)) first -= 1;

  let last = transcriptPosition;
  while (!endsSentence(words, last)) last += 1;

  const sentenceWords = words.slice(first, last + 1);
  return {
    word: clickedWord.text,
    sentence: sentenceWords.map((word) => word.text).join(' '),
    wordPosition: transcriptPosition - first,
  };
}
