export type WordRange = { start: number; end: number };

// The words the browser's selection covers inside the transcript, or null when nothing is
// selected there. Works the same for a mouse drag and for touch selection handles.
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
