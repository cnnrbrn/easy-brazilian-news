import { AboveWord } from './above-word';

type WordGlossProps = {
  // Null while the translation loads.
  text: string | null;
};

// The translation above a clicked word. Hidden from screen readers: read out mid-sentence, it
// would break up the Portuguese.
export function WordGloss({ text }: WordGlossProps) {
  return (
    <AboveWord>
      <span aria-hidden="true" className="text-link">
        {text ?? <span className="my-1 block h-3 w-13 rounded-sm bg-card-line lg:bg-line" />}
      </span>
    </AboveWord>
  );
}
