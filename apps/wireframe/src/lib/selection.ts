export type WordRange = { start: number; end: number };

// The words a mouse drag covers inside the transcript, or null when nothing is selected there.
export function wordRangeFromSelection(container: HTMLElement): WordRange | null {
  const selection = window.getSelection();
  if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  const indexes: number[] = [];

  for (const wordElement of container.querySelectorAll<HTMLElement>('[data-word-index]')) {
    if (!range.intersectsNode(wordElement)) continue;
    if (!selectsAnyLetters(range, wordElement)) continue;
    indexes.push(Number(wordElement.dataset.wordIndex));
  }

  if (indexes.length === 0) return null;
  return { start: Math.min(...indexes), end: Math.max(...indexes) };
}

// A selection that ends right at the start of a word "intersects" it without selecting any
// of its letters. Checked on the word's own text node, so a gloss inside the span is ignored.
function selectsAnyLetters(range: Range, wordElement: HTMLElement): boolean {
  const textNode = Array.from(wordElement.childNodes).find(
    (node) => node.nodeType === Node.TEXT_NODE,
  );
  if (textNode === undefined) return false;

  const overlap = document.createRange();
  overlap.selectNodeContents(textNode);
  if (range.compareBoundaryPoints(Range.START_TO_START, overlap) > 0) {
    overlap.setStart(range.startContainer, range.startOffset);
  }
  if (range.compareBoundaryPoints(Range.END_TO_END, overlap) < 0) {
    overlap.setEnd(range.endContainer, range.endOffset);
  }
  return overlap.toString().trim() !== '';
}

type SentenceWord = { sentenceIndex: number };

// The selection after a tap on a word. A tap on a later word in the same sentence as a single
// selected word makes the two the first and last words of a phrase. Any other tap selects just
// the tapped word.
export function selectionAfterTap(
  current: WordRange | null,
  tappedIndex: number,
  words: readonly SentenceWord[],
): WordRange {
  const tappedWord = { start: tappedIndex, end: tappedIndex };

  if (current === null) return tappedWord;
  if (current.start !== current.end) return tappedWord;
  if (tappedIndex <= current.start) return tappedWord;
  if (areInDifferentSentences(current.start, tappedIndex, words)) return tappedWord;

  return { start: current.start, end: tappedIndex };
}

function areInDifferentSentences(
  firstIndex: number,
  secondIndex: number,
  words: readonly SentenceWord[],
): boolean {
  const first = words[firstIndex];
  const second = words[secondIndex];
  if (first === undefined || second === undefined) return true;
  return first.sentenceIndex !== second.sentenceIndex;
}

// Whether a tap on a later word could still turn this word into a phrase.
export function hasLaterWordInSentence(index: number, words: readonly SentenceWord[]): boolean {
  const word = words[index];
  const nextWord = words[index + 1];
  if (word === undefined || nextWord === undefined) return false;
  return word.sentenceIndex === nextWord.sentenceIndex;
}
