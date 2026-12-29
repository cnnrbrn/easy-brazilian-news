import type { Ref } from 'react';

import { LoginForm } from './login-form';

type SignInDialogProps = {
  // The parent opens it with showModal().
  ref: Ref<HTMLDialogElement>;
  // What logging in gets the reader, such as "Get the free PDF".
  heading: string;
  onSignedIn: () => void;
  onClose: () => void;
};

// A sheet from the bottom on phones; a centred box from md up. Escape closes it.
export function SignInDialog({ ref, heading, onSignedIn, onClose }: SignInDialogProps) {
  return (
    <dialog
      ref={ref}
      aria-label={heading}
      className="mt-auto mb-0 w-full max-w-none rounded-t-2xl bg-bg px-5 pt-3 pb-8 text-text shadow-[0_-8px_32px_#0B153033] backdrop:bg-video-bg/55 md:m-auto md:max-w-110 md:rounded-2xl md:py-8 md:shadow-[0_24px_64px_#0B15304D] dark:bg-surface"
    >
      <div className="flex flex-col gap-md">
        <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-[2px] bg-line md:hidden" />
        <div className="pt-sm md:pt-0">
          <LoginForm
            heading={heading}
            intro="Log in or create an account. No password needed."
            headingLevel="h2"
            headerAction={
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 shrink-0 items-center rounded-md border border-line px-3.5 text-[15px]/[18px] font-medium"
              >
                Close
              </button>
            }
            onSignedIn={onSignedIn}
          />
        </div>
      </div>
    </dialog>
  );
}
