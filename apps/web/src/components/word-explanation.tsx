import type { Explanation } from '../lib/use-explanations';
import { ExplanationMessage } from './explanation-message';

type WordExplanationProps = {
  explanation: Explanation;
  onTryAgain: () => void;
  onLogIn: () => void;
};

// Under "Play from here": what the word means, then its sentence in English.
export function WordExplanation({ explanation, onTryAgain, onLogIn }: WordExplanationProps) {
  if (explanation.status === 'loading') {
    return (
      <>
        <hr className="border-line" />
        <div className="h-3 rounded-sm bg-line" />
        <div className="h-3 w-[85%] rounded-sm bg-line" />
        <div className="h-3 w-[55%] rounded-sm bg-line" />
      </>
    );
  }

  if (explanation.status !== 'loaded') {
    return (
      <>
        <hr className="border-line" />
        <ExplanationMessage status={explanation.status} onTryAgain={onTryAgain} onLogIn={onLogIn} />
      </>
    );
  }

  const [meaning = '', ...sentenceInEnglish] = explanation.text.split('\n\n');
  // The API puts Portuguese between ** and **, so every second part is Portuguese.
  const meaningParts = meaning.split('**');

  return (
    <>
      <hr className="border-line" />
      <p className="text-[15px]/[22px] max-lg:text-lg/xl">
        {meaningParts.map((part, index) => {
          const isPortuguese = index % 2 === 1;
          if (!isPortuguese) return part;
          return (
            <b key={index} lang="pt-BR" className="font-semibold">
              {part}
            </b>
          );
        })}
      </p>
      <p className="text-[15px]/[22px] text-muted max-lg:text-lg/xl">
        {sentenceInEnglish.join(' ')}
      </p>
    </>
  );
}
