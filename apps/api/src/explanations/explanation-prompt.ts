import type { Prompt } from '../copy/text-generator';
import type { WordInSentence } from '../translations/word-in-sentence';

const INSTRUCTIONS = [
  'You help English speakers learning Brazilian Portuguese at intermediate level.',
  'The input is the script of one episode of slow news in Brazilian Portuguese, then one sentence from it with a word marked [[like this]].',
  'Explain in English what the marked word means in that sentence. The reader does not see the mark, so never write "the marked word".',
  'Write two short paragraphs separated by a blank line, at most 60 words in total.',
  'First paragraph: start with what the word means here, then add only what helps, one fact per short sentence. If it is part of a fixed expression, explain the whole expression. If it is a pronoun, say who or what it refers to. If it is a verb, use two short sentences: first its meaning here, then its tense and infinitive with a short example of the same form, like this: **Moravam** means "lived" here. It is the past tense of **morar** ("to live"), as in **eles moravam**, "they lived". Only if the sentence leaves out who does it, add who that is. If it is a contraction, show its parts, for example **no** = **em** + **o**. Leave out whatever does not apply.',
  'Second paragraph: a natural English translation of the whole sentence, and nothing else.',
  'Use the rest of the script to work out the meaning, but add no facts, names or numbers it does not contain.',
  'Use plain words, and no grammar terms beyond common ones such as "verb", "plural" or "past tense". Never write "third person singular".',
  'In the first paragraph, put every Portuguese word or phrase between double asterisks, **like this**, with no quotation marks, and every English meaning in double quotation marks. Add neither to the second paragraph.',
  'Apart from those asterisks, plain text only: no headings, lists, other Markdown, dashes between clauses or [[ ]].',
  'Use British spelling, for example "colour", "organise" and "centre".',
  'Reply with the two paragraphs and nothing else.',
].join('\n');

/** Asks what one word means where it's used, with the whole script as context. */
export function explanationPrompt(
  script: string,
  { sentence, wordPosition }: WordInSentence,
): Prompt {
  // Marked by position: the same word can be in the sentence twice.
  const markedSentence = sentence
    .split(' ')
    .map((word, index) => (index === wordPosition ? `[[${word}]]` : word))
    .join(' ');

  // The script comes first because some providers charge less for a start they have seen before.
  return {
    instructions: INSTRUCTIONS,
    input: `Script:\n${script}\n\nSentence:\n${markedSentence}`,
  };
}
