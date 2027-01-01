import { Fragment, type ReactNode } from 'react';

import type { TranscriptWord } from '../lib/stories';
import { type Glosses, hasNoTranslation } from '../lib/use-glosses';
import { WordGloss } from './word-gloss';

type TranscriptWordsProps = {
  words: TranscriptWord[];
  // The word the video is saying now, or null before the first word.
  spokenIndex: number | null;
  // The translations the reader has opened.
  glosses: Glosses;
  // The word the reader clicked last, or null before the first click.
  selectedIndex: number | null;
  // Why the selected word has no translation. Only above that word, or messages would overlap.
  translationMessage: ReactNode;
  onClickWord: (index: number) => void;
};

// One <span> per word, so a single word can be styled and clicked. The space sits outside the
// <span>, so a highlight never covers it.
export function TranscriptWords({
  words,
  spokenIndex,
  glosses,
  selectedIndex,
  translationMessage,
  onClickWord,
}: TranscriptWordsProps) {
  return words.map((word) => {
    const gloss = glosses.get(word.index);
    const isSelected = word.index === selectedIndex;
    const isTranslated = gloss?.isShown === true && !hasNoTranslation(gloss);
    // A word without a translation is underlined only while its message shows.
    const isUnderlined = isTranslated || (isSelected && gloss?.isShown === true);

    return (
      <Fragment key={word.index}>
        <span
          onClick={() => onClickWord(word.index)}
          className={`relative cursor-pointer ${wordClasses(word.index === spokenIndex, isUnderlined)}`}
        >
          {isTranslated && <WordGloss text={gloss.text} />}
          {isSelected && translationMessage}
          {word.text}
        </span>{' '}
      </Fragment>
    );
  });
}

function wordClasses(isSpoken: boolean, isUnderlined: boolean) {
  if (isSpoken && isUnderlined) return `${spokenWordClasses} ${underlineBelowMarkerClasses}`;
  if (isSpoken) return spokenWordClasses;
  if (isUnderlined) return 'border-b-2 border-link';
  return '';
}

// The marker from the design. The negative margin cancels the padding, so the text never shifts
// sideways as the marker moves. The bottom edge shows on the light theme only.
const spokenWordClasses =
  '-mx-1 rounded-sm border-b-2 border-marker-edge bg-marker px-1 text-on-marker dark:border-transparent';

// A 2px gap, then the green line. Shadows, because the marker already uses the border. The gap has
// the colour behind the text: a card below lg, the page on desktop.
const underlineBelowMarkerClasses =
  'shadow-[0_2px_var(--color-card),0_4px_var(--color-link)] lg:shadow-[0_2px_var(--color-bg),0_4px_var(--color-link)]';
