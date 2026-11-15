import { useEffect } from 'react';

import { hideToast, useAppState } from '../state/store';
import { CheckIcon } from './icons';

const TOAST_MS = 4000;

export function Toast() {
  const toast = useAppState((current) => current.toast);

  useEffect(() => {
    if (toast === null) return;
    const timerId = window.setTimeout(() => hideToast(toast.id), TOAST_MS);
    return () => window.clearTimeout(timerId);
  }, [toast]);

  // The live region stays in the page, so screen readers announce each new message.
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-5 bottom-6 z-50 flex justify-center"
    >
      {toast && (
        <div className="flex w-full max-w-87.5 items-center gap-2.5 rounded-lg bg-ink px-4 py-3.5 text-white">
          <CheckIcon className="stroke-white" />
          <p className="text-[15px]/5 font-medium">{toast.message}</p>
        </div>
      )}
    </div>
  );
}
