import { Fragment } from 'react';

import type { TranscriptWord } from '../lib/stories';

// One <span> per word, so a single word can be styled. The space sits outside the <span>, so a
// highlight never covers it.
export function TranscriptWords({ words }: { words: TranscriptWord[] }) {
  return words.map((word) => (
    <Fragment key={word.index}>
      <span>{word.text}</span>{' '}
    </Fragment>
  ));
}
