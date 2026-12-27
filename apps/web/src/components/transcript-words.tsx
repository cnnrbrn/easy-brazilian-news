import { Fragment } from 'react';

import type { TranscriptWord } from '../lib/stories';
import { type Glosses, hasNoTranslation } from '../lib/use-glosses';
import { WordGloss } from './word-gloss';

type TranscriptWordsProps = {
  words: TranscriptWord[];
  // The word the video is saying now, or null before the first word.
  spokenIndex: number | null;
  // The translations the reader has opened.
  glosses: Glosses;
  onClickWord: (index: number) => void;
};

// One <span> per word, so a single word can be styled and clicked. The space sits outside the
// <span>, so a highlight never covers it.
export function TranscriptWords({
  words,
  spokenIndex,
  glosses,
  onClickWord,
}: TranscriptWordsProps) {
  return words.map((word) => {
    const gloss = glosses.get(word.index);
    const isGlossed = gloss?.isShown === true;

    return (
      <Fragment key={word.index}>
        <span
          onClick={() => onClickWord(word.index)}
          className={`relative cursor-pointer ${wordClasses(word.index === spokenIndex, isGlossed)}`}
        >
          {isGlossed && !hasNoTranslation(gloss) && <WordGloss text={gloss.text} />}
          {word.text}
        </span>{' '}
      </Fragment>
    );
  });
}

function wordClasses(isSpoken: boolean, isGlossed: boolean) {
  if (isSpoken && isGlossed) return `${spokenWordClasses} ${underlineBelowMarkerClasses}`;
  if (isSpoken) return spokenWordClasses;
  if (isGlossed) return 'border-b-2 border-link';
  return '';
}

// The marker from the design. The negative margin cancels the padding, so the text never shifts
// sideways as the marker moves. The bottom edge shows on the light theme only.
const spokenWordClasses =
  '-mx-1 rounded-sm border-b-2 border-marker-edge bg-marker px-1 text-on-marker dark:border-transparent';

// A 2px gap, then the green line. Shadows, because the marker already uses the border.
const underlineBelowMarkerClasses = 'shadow-[0_2px_var(--color-bg),0_4px_var(--color-link)]';
