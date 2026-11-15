import { useEffect, type RefObject } from 'react';

import { wordRangeFromSelection, type WordRange } from '../lib/selection';

// Touch selection handles fire selectionchange on every move; wait until they settle.
const TOUCH_SETTLE_MS = 700;

// A click on a word selects that word. A selection (mouse drag, double-click, or long-press
// and the browser's own handles on touch) selects the words it covers.
// The browser's selection is never cleared or re-rendered while the learner adjusts it:
// word spans keep their text nodes, so the handles stay put.
export function usePhraseSelection(
  containerRef: RefObject<HTMLElement | null>,
  onSelect: (range: WordRange) => void,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    let settleTimer: number | undefined;
    let isMouseDown = false;
    // Moving a handle without changing the words shouldn't count as another translation.
    let lastSelectionKey = '';

    function resolveSelection() {
      if (container === null) return;
      const range = wordRangeFromSelection(container);
      if (range === null) {
        lastSelectionKey = '';
        return;
      }

      const key = `${range.start}-${range.end}`;
      if (key === lastSelectionKey) return;
      lastSelectionKey = key;
      onSelect(range);
    }

    function handleSelectionChange() {
      window.clearTimeout(settleTimer);
      // A mouse drag is resolved once, on release.
      if (isMouseDown) return;
      settleTimer = window.setTimeout(resolveSelection, TOUCH_SETTLE_MS);
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse') isMouseDown = true;
    }

    function handlePointerUp(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !isMouseDown) return;
      isMouseDown = false;
      window.clearTimeout(settleTimer);
      resolveSelection();
    }

    function handleClick(event: MouseEvent) {
      // A drag ends in a click too; the selection handlers above deal with it.
      const selection = window.getSelection();
      if (selection !== null && !selection.isCollapsed) return;
      if (!(event.target instanceof Element)) return;

      const wordElement = event.target.closest<HTMLElement>('[data-word-index]');
      if (wordElement === null) return;

      const index = Number(wordElement.dataset.wordIndex);
      lastSelectionKey = `${index}-${index}`;
      onSelect({ start: index, end: index });
    }

    document.addEventListener('selectionchange', handleSelectionChange);
    container.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('click', handleClick);

    return () => {
      window.clearTimeout(settleTimer);
      document.removeEventListener('selectionchange', handleSelectionChange);
      container.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('click', handleClick);
    };
  }, [containerRef, onSelect]);
}
