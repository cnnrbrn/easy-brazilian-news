import { useNavigate } from '@tanstack/react-router';
import { useActionState, useId, useRef } from 'react';

import { authClient } from '../lib/auth-client';

// sign-in-too-old: Better Auth only lets a sign-in less than a day old delete the account.
type DeleteResult = { failure: 'sign-in-too-old' | 'request-failed' | null };

// A modal <dialog> sits in the browser's top layer, above the page, so it needs no portal.
// showModal() also moves focus to Cancel, the first button, so Enter doesn't delete by accident.
export function DeleteAccount() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const navigate = useNavigate();

  async function deleteAccount(): Promise<DeleteResult> {
    const { error } = await authClient.deleteUser();

    if (error) {
      dialogRef.current?.close();
      if (error.code === 'SESSION_EXPIRED') return { failure: 'sign-in-too-old' };
      return { failure: 'request-failed' };
    }

    // Navigating runs the root's beforeLoad again, so the header sees the reader is signed out.
    await navigate({ to: '/' });
    return { failure: null };
  }

  const [deleteResult, formAction, isDeleting] = useActionState(deleteAccount, { failure: null });

  // /login sends signed-in readers away, so the old session has to end first.
  async function logInAgain() {
    await authClient.signOut();
    await navigate({ to: '/login', search: { redirect: '/account' } });
  }

  function openDialog() {
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-[22px]/[28px] font-semibold">Delete account</h2>
      <p className="text-[15px]/[22px] text-muted">
        Deletes your account and email address. This can't be undone.
      </p>
      <button
        type="button"
        onClick={openDialog}
        aria-haspopup="dialog"
        className="h-12 rounded-md border border-error text-base/sm font-medium text-error"
      >
        Delete account
      </button>
      {deleteResult.failure === 'sign-in-too-old' && (
        <p role="alert" className="text-[15px]/[22px] font-medium text-error">
          For your safety,{' '}
          <button type="button" onClick={logInAgain} className="underline">
            log in again
          </button>{' '}
          to delete your account.
        </p>
      )}
      {deleteResult.failure === 'request-failed' && (
        <p role="alert" className="text-[15px]/[22px] font-medium text-error">
          We couldn't delete your account. Check your connection and try again.
        </p>
      )}

      {/* A sheet from the bottom on phones, like the sign-in pop-up; a centred box from md up. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="mt-auto mb-0 w-full max-w-none rounded-t-2xl bg-bg px-5 pt-3 pb-8 text-text shadow-[0_-8px_32px_#0B153033] backdrop:bg-[#0B1530]/55 md:m-auto md:max-w-100 md:rounded-2xl md:border md:border-line md:p-6 md:shadow-[0_24px_64px_#0B153026] dark:bg-surface"
      >
        <form action={formAction} className="flex flex-col gap-md md:gap-3">
          <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-[2px] bg-line md:hidden" />
          <div className="flex flex-col gap-1.5 pt-sm md:pt-0">
            <h2
              id={titleId}
              className="font-heading text-[28px]/[32px] font-semibold md:text-[26px]/[30px]"
            >
              Delete your account?
            </h2>
            <p id={descriptionId} className="text-[15px]/[22px] text-muted">
              This deletes your account and email address. It can't be undone.
            </p>
          </div>
          {/* Cancel comes first for Tab and focus; on phones Delete is drawn on top. */}
          <div className="flex flex-col-reverse gap-md md:flex-row md:gap-3 md:pt-sm">
            <button
              type="button"
              onClick={closeDialog}
              className="h-12 rounded-md border border-line text-base/sm font-medium md:flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isDeleting}
              className="h-12 rounded-md bg-error text-base/sm font-semibold text-bg disabled:opacity-60 md:flex-[1.4]"
            >
              {isDeleting ? 'Deleting…' : 'Delete account'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
