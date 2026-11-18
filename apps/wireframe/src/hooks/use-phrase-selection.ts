import { useEffect, type RefObject } from 'react';

import type { Word } from '../data/episodes';
import { selectionAfterTap, wordRangeFromSelection, type WordRange } from '../lib/selection';

// A tap or click on a word selects it, and a tap on a later word in the same sentence makes a
// phrase. A mouse drag also selects a phrase. Touch selection (long-press and the browser's
// handles) is left alone: in testing, the browser's copy and translate menus covered the page.
export function usePhraseSelection(
  containerRef: RefObject<HTMLElement | null>,
  words: readonly Word[],
  selection: WordRange | null,
  onSelect: (range: WordRange) => void,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    let isMouseDown = false;

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse') isMouseDown = true;
    }

    // A mouse drag is resolved once, on release, even if it ends outside the transcript.
    function handlePointerUp(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !isMouseDown) return;
      isMouseDown = false;
      if (container === null) return;

      const range = wordRangeFromSelection(container);
      if (range !== null) onSelect(range);
    }

    function handleClick(event: MouseEvent) {
      // A drag ends in a click too; handlePointerUp deals with it.
      const browserSelection = window.getSelection();
      if (browserSelection !== null && !browserSelection.isCollapsed) return;
      if (!(event.target instanceof Element)) return;

      const wordElement = event.target.closest<HTMLElement>('[data-word-index]');
      if (wordElement === null) return;

      const tappedIndex = Number(wordElement.dataset.wordIndex);
      onSelect(selectionAfterTap(selection, tappedIndex, words));
    }

    container.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('pointerup', handlePointerUp);
    container.addEventListener('click', handleClick);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('click', handleClick);
    };
  }, [containerRef, words, selection, onSelect]);
}
