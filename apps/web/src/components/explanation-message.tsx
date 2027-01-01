import { EXPLANATIONS_PER_DAY_LOGGED_IN, EXPLANATIONS_PER_DAY_LOGGED_OUT } from '@ebn/contracts';
import { useRouteContext } from '@tanstack/react-router';

type ExplanationMessageProps = {
  status: 'failed' | 'limitReached';
  onTryAgain: () => void;
  onLogIn: () => void;
};

// Shown in place of the explanation when there isn't one.
export function ExplanationMessage({ status, onTryAgain, onLogIn }: ExplanationMessageProps) {
  const { signedInUser } = useRouteContext({ from: '__root__' });

  if (status === 'failed') {
    return (
      <p className="text-[15px]/[22px] text-error max-lg:text-lg/xl">
        The explanation didn’t load.{' '}
        <button type="button" onClick={onTryAgain} className="cursor-pointer underline">
          Try again
        </button>
      </p>
    );
  }

  if (signedInUser !== null) {
    return (
      <>
        <p className="text-[15px]/[22px] font-semibold max-lg:text-lg/xl">
          You’ve used today’s explanations. More tomorrow.
        </p>
        <p className="text-[15px]/[22px] text-muted max-lg:text-lg/xl">
          The video and transcript still work as normal.
        </p>
      </>
    );
  }

  return (
    <>
      <p className="text-[15px]/[22px] font-semibold max-lg:text-lg/xl">
        You’ve used today’s {EXPLANATIONS_PER_DAY_LOGGED_OUT} free explanations. Log in for{' '}
        {EXPLANATIONS_PER_DAY_LOGGED_IN} a day. It’s free.
      </p>
      <button
        type="button"
        onClick={onLogIn}
        aria-haspopup="dialog"
        className="flex h-12 shrink-0 cursor-pointer items-center justify-center rounded-md bg-text text-base/sm font-semibold text-bg"
      >
        Log in
      </button>
    </>
  );
}
