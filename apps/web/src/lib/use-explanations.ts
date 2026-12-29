import { useState } from 'react';

import { explainWord, type ExplainWordResult } from './explain-word';

export type Explanation = { status: 'loading' } | { status: 'failed' } | ExplainWordResult;

// Every explanation the reader has opened, keyed by the word's place in the whole transcript.
// So a slow answer is saved under its own word, even if the reader has clicked another since.
export function useExplanations(slug: string) {
  const [explanations, setExplanations] = useState<ReadonlyMap<number, Explanation>>(new Map());

  function saveExplanation(wordIndex: number, explanation: Explanation) {
    setExplanations((current) => new Map(current).set(wordIndex, explanation));
  }

  async function loadExplanation(wordIndex: number) {
    // Asking again would use up another of the day's explanations.
    const existingStatus = explanations.get(wordIndex)?.status;
    if (existingStatus === 'loading' || existingStatus === 'loaded') return;

    saveExplanation(wordIndex, { status: 'loading' });
    try {
      const result = await explainWord({ data: { slug, transcriptPosition: wordIndex } });
      saveExplanation(wordIndex, result);
    } catch (error) {
      console.error('Explanation failed', error);
      saveExplanation(wordIndex, { status: 'failed' });
    }
  }

  return { explanations, loadExplanation };
}
