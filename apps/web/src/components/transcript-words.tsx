import { Fragment } from 'react';

import type { TranscriptWord } from '../lib/stories';

type TranscriptWordsProps = {
  words: TranscriptWord[];
  // The word the video is saying now, or null before the first word.
  spokenIndex: number | null;
};

// One <span> per word, so a single word can be styled. The space sits outside the <span>, so a
// highlight never covers it.
export function TranscriptWords({ words, spokenIndex }: TranscriptWordsProps) {
  return words.map((word) => (
    <Fragment key={word.index}>
      <span className={word.index === spokenIndex ? spokenWordClasses : undefined}>
        {word.text}
      </span>{' '}
    </Fragment>
  ));
}

// The marker from the design. The negative margin cancels the padding, so the text never shifts
// sideways as the marker moves. The bottom edge shows on the light theme only.
const spokenWordClasses =
  '-mx-1 rounded-sm border-b-2 border-marker-edge bg-marker px-1 text-on-marker dark:border-transparent';
