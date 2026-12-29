import type { ReactNode } from 'react';

import { withoutPunctuation } from '../lib/without-punctuation';

type SelectedWordProps = {
  word: string;
  // Why the word has no translation, if it hasn't.
  message: ReactNode;
  explanation: ReactNode;
  onPlayFromHere: () => void;
};

// Shown in the side panel on desktop and in the bottom drawer on phone and tablet.
export function SelectedWord({ word, message, explanation, onPlayFromHere }: SelectedWordProps) {
  return (
    <>
      <p className="font-heading text-xl/xl font-semibold" lang="pt-BR">
        {withoutPunctuation(word)}
      </p>
      {message}
      <button
        type="button"
        onClick={onPlayFromHere}
        className="flex h-12 cursor-pointer items-center justify-center gap-sm rounded-md border border-line text-[15px]/[20px] font-medium lg:h-11"
      >
        <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 shrink-0">
          <path d="M2 1 L11 6 L2 11 Z" fill="currentColor" />
        </svg>
        Play from here
      </button>
      {explanation}
    </>
  );
}
