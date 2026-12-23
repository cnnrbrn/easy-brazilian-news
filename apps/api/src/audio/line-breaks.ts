import { MAX_BLOCK_CHARACTERS, type Word } from '@ebn/contracts';

// A closing quote or bracket can follow the full stop: «Vamos.» still ends the sentence.
const SENTENCE_END = /[.?!]["'”»)]*$/;
const CLAUSE_END = /[,;:]["'”»)]*$/;

// + 1 for the space after each word, the same count the admin's "Too long" check uses.
function countCharacters(words: Word[]) {
  return words.reduce((total, word) => total + word.text.length + 1, 0);
}

// The word to break after in a long sentence: the comma nearest the middle, or the nearest word.
function middleBreak(words: Word[], first: number, last: number) {
  const half = countCharacters(words.slice(first, last + 1)) / 2;
  const candidates: { index: number; distance: number; endsClause: boolean }[] = [];
  let charactersSoFar = 0;

  // Never the last word: breaking after it would leave the second half empty.
  words.slice(first, last).forEach((word, offset) => {
    charactersSoFar += word.text.length + 1;
    candidates.push({
      index: first + offset,
      distance: Math.abs(charactersSoFar - half),
      endsClause: CLAUSE_END.test(word.text),
    });
  });

  const clauseEnds = candidates.filter((candidate) => candidate.endsClause);
  const choices = clauseEnds.length > 0 ? clauseEnds : candidates;
  const nearest = choices.reduce((best, candidate) =>
    candidate.distance < best.distance ? candidate : best,
  );
  return nearest.index;
}

// Halves again until every part fits, since one split can still leave a part over the limit.
function breaksInsideLongSentence(words: Word[], first: number, last: number): number[] {
  if (countCharacters(words.slice(first, last + 1)) <= MAX_BLOCK_CHARACTERS) return [];

  const splitAfter = middleBreak(words, first, last);
  return [
    ...breaksInsideLongSentence(words, first, splitAfter),
    splitAfter,
    ...breaksInsideLongSentence(words, splitAfter + 1, last),
  ];
}

/** One sentence per screen, a title on its own screen, and long sentences split to fit. */
export function findLineBreaks(words: Word[]): number[] {
  const breaks: number[] = [];
  let sentenceStart = 0;

  words.forEach((word, index) => {
    const endsTitle = word.title === true && words[index + 1]?.title !== true;
    const isLastWord = index === words.length - 1;
    if (!SENTENCE_END.test(word.text) && !endsTitle && !isLastWord) return;

    breaks.push(...breaksInsideLongSentence(words, sentenceStart, index));
    // The last word ends the last screen anyway.
    if (!isLastWord) breaks.push(index);
    sentenceStart = index + 1;
  });

  return breaks;
}
