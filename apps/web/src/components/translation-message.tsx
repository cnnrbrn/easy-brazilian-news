import { useRouteContext } from '@tanstack/react-router';
import { type MouseEvent, useEffect } from 'react';

import { AboveWord } from './above-word';

type TranslationMessageProps = {
  status: 'failed' | 'limitReached';
  onTryAgain: () => void;
  onLogIn: () => void;
  onHide: () => void;
};

// Shown above the clicked word, in place of its translation. A bubble, because it's wider than one
// word: it has to look like it's floating over the translations beside it.
export function TranslationMessage({
  status,
  onTryAgain,
  onLogIn,
  onHide,
}: TranslationMessageProps) {
  const { signedInUser } = useRouteContext({ from: '__root__' });

  // A click anywhere hides it. On the window, so a click on a word reaches the word first.
  useEffect(() => {
    window.addEventListener('click', onHide);
    return () => window.removeEventListener('click', onHide);
  }, [onHide]);

  // Stops the click there, or it would also hide the message.
  function clickButton(event: MouseEvent, action: () => void) {
    event.stopPropagation();
    action();
  }

  return (
    <AboveWord isBubble>
      <span
        role="alert"
        lang="en"
        className="mb-0.5 block rounded-md border border-line bg-bg px-3 py-1.5 text-text shadow-[0_2px_8px_#10214A33] dark:border-field"
      >
        {status === 'failed' && (
          <>
            Translation didn’t load.{' '}
            <button
              type="button"
              onClick={(event) => clickButton(event, onTryAgain)}
              className={buttonClasses}
            >
              Try again
            </button>
          </>
        )}
        {status === 'limitReached' && signedInUser !== null && (
          <>Translation limit reached. More tomorrow.</>
        )}
        {status === 'limitReached' && signedInUser === null && (
          <>
            Translation limit reached.{' '}
            <button
              type="button"
              onClick={(event) => clickButton(event, onLogIn)}
              aria-haspopup="dialog"
              className={buttonClasses}
            >
              Log in
            </button>
          </>
        )}
      </span>
    </AboveWord>
  );
}

const buttonClasses = 'cursor-pointer text-link underline';
