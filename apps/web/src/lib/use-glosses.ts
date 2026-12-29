import { useState } from 'react';

import { translateWord } from './translate-word';

// The translation above one word. `text` is null until it has loaded.
export type Gloss = {
  status: 'loading' | 'loaded' | 'failed' | 'limitReached';
  text: string | null;
  // False once the reader has clicked to remove it. If there's no translation, this is whether the
  // message saying why is shown.
  isShown: boolean;
};

// A message above the word says why, and the next click on the word asks again.
export function hasNoTranslation(gloss: Gloss) {
  return gloss.status === 'failed' || gloss.status === 'limitReached';
}

// Keyed by the word's place in the whole transcript.
export type Glosses = ReadonlyMap<number, Gloss>;

// Every gloss the reader has opened. A removed one is only hidden, so bringing it back doesn't
// use up another of the day's translations.
export function useGlosses(slug: string) {
  const [glosses, setGlosses] = useState<Glosses>(new Map());

  function updateGloss(wordIndex: number, changes: Partial<Gloss>) {
    setGlosses((current) => {
      const gloss = current.get(wordIndex) ?? { status: 'loading', text: null, isShown: true };
      return new Map(current).set(wordIndex, { ...gloss, ...changes });
    });
  }

  async function showGloss(wordIndex: number) {
    const existing = glosses.get(wordIndex);
    if (existing && !hasNoTranslation(existing)) {
      updateGloss(wordIndex, { isShown: true });
      return;
    }

    updateGloss(wordIndex, { status: 'loading', isShown: true });
    try {
      const result = await translateWord({ data: { slug, transcriptPosition: wordIndex } });
      updateGloss(wordIndex, result);
    } catch (error) {
      console.error('Translation failed', error);
      updateGloss(wordIndex, { status: 'failed' });
    }
  }

  function hideGloss(wordIndex: number) {
    updateGloss(wordIndex, { isShown: false });
  }

  return { glosses, showGloss, hideGloss };
}
