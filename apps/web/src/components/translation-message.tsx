import { TRANSLATIONS_PER_DAY_LOGGED_IN, TRANSLATIONS_PER_DAY_LOGGED_OUT } from '@ebn/contracts';
import { Link, useLocation, useRouteContext } from '@tanstack/react-router';

import type { Gloss } from '../lib/use-glosses';

type TranslationMessageProps = {
  status: Gloss['status'];
  onTryAgain: () => void;
};

// Shown under the selected word when it has no translation.
export function TranslationMessage({ status, onTryAgain }: TranslationMessageProps) {
  const { signedInUser } = useRouteContext({ from: '__root__' });
  // So Log in can bring the reader back to this page.
  const currentPath = useLocation({ select: (location) => location.href });

  if (status === 'failed') {
    return (
      <p className="text-[15px]/[22px] text-error">
        The translation didn’t load.{' '}
        <button type="button" onClick={onTryAgain} className="cursor-pointer underline">
          Try again
        </button>
      </p>
    );
  }

  if (status !== 'limitReached') return null;

  if (signedInUser !== null) {
    return (
      <>
        <p className="text-[15px]/[22px] font-semibold">
          You’ve used today’s translations. More tomorrow.
        </p>
        <p className="text-[15px]/[22px] text-muted">
          The video and transcript still work as normal.
        </p>
      </>
    );
  }

  return (
    <>
      <p className="text-[15px]/[22px] font-semibold">
        You’ve used today’s {TRANSLATIONS_PER_DAY_LOGGED_OUT} free translations. Log in for{' '}
        {TRANSLATIONS_PER_DAY_LOGGED_IN} a day. It’s free.
      </p>
      <Link
        to="/login"
        search={{ redirect: currentPath }}
        className="flex h-12 shrink-0 items-center justify-center rounded-md bg-text text-base/sm font-semibold text-bg"
      >
        Log in
      </Link>
    </>
  );
}
