import { useState } from 'react';

import { useTimers } from '../hooks/use-timers';
import { openLogin, showToast, useAppState } from '../state/store';
import { DownloadIcon } from './icons';

const PREPARE_PDF_MS = 900;

// Flow 3. Logged out, it opens the login; the store finishes the download afterwards.
export function PdfLink() {
  const isLoggedIn = useAppState((current) => current.userEmail !== null);
  const [isPreparing, setIsPreparing] = useState(false);
  const timers = useTimers();

  function handleClick() {
    if (!isLoggedIn) {
      openLogin('pdf');
      return;
    }
    setIsPreparing(true);
    timers.after(PREPARE_PDF_MS, () => {
      setIsPreparing(false);
      showToast('PDF downloaded.');
    });
  }

  return (
    <div className="flex flex-col items-end gap-0.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPreparing}
        className="flex items-center gap-1.5 text-[15px]/4.5 font-medium underline underline-offset-2 disabled:text-muted disabled:no-underline"
      >
        {!isPreparing && <DownloadIcon />}
        {isPreparing ? 'Preparing PDF…' : 'Download PDF'}
      </button>
      {!isLoggedIn && <p className="text-[13px]/4 text-muted">Free with an account</p>}
    </div>
  );
}
