import { useCallback, useEffect, useRef, useState } from 'react';

import type { Word } from '../data/episodes';
import { findTranslation, type Translation } from '../data/translations';
import { hasLaterWordInSentence, type WordRange } from '../lib/selection';
import { spendTranslationTap } from '../state/store';
import { FAKE_SERVER_DELAY_MS } from './use-timers';

// "blocked" means today's limit is used up.
export type LoadStatus = 'loading' | 'ready' | 'blocked';

export type Explanation = {
  range: WordRange;
  selectedText: string;
  translation: Translation;
  // A single word that a tap on a later word could still turn into a phrase.
  canStartPhrase: boolean;
  glossStatus: LoadStatus;
  contextStatus: LoadStatus;
};

function readyUnlessBlocked(status: LoadStatus): LoadStatus {
  return status === 'blocked' ? 'blocked' : 'ready';
}

export function useExplanation(words: readonly Word[], sentenceTranslations: readonly string[]) {
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const timerId = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerId.current), []);

  // Stable, so the memoised transcript doesn't re-render on every frame of the video.
  const select = useCallback(
    (range: WordRange) => {
      const { glossAllowed, contextAllowed } = spendTranslationTap();
      const selectedWords = words.slice(range.start, range.end + 1);
      const selectedText = selectedWords
        .map((word) => word.text)
        .join(' ')
        .replace(/[.,;:!?]+$/, '');

      setExplanation({
        range,
        selectedText,
        translation: findTranslation(selectedWords, sentenceTranslations),
        canStartPhrase: range.start === range.end && hasLaterWordInSentence(range.start, words),
        glossStatus: glossAllowed ? 'loading' : 'blocked',
        contextStatus: contextAllowed ? 'loading' : 'blocked',
      });

      window.clearTimeout(timerId.current);
      timerId.current = window.setTimeout(() => {
        setExplanation((current) =>
          current === null
            ? null
            : {
                ...current,
                glossStatus: readyUnlessBlocked(current.glossStatus),
                contextStatus: readyUnlessBlocked(current.contextStatus),
              },
        );
      }, FAKE_SERVER_DELAY_MS);
    },
    [words, sentenceTranslations],
  );

  const close = useCallback(() => {
    window.clearTimeout(timerId.current);
    setExplanation(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  return { explanation, select, close };
}
