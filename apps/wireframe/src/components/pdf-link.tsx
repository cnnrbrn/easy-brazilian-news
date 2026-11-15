import { useState } from 'react';

import { useTimers } from '../hooks/use-timers';
import { openLogin, showToast, useAppState } from '../state/store';
import { DownloadIcon } from './icons';
import { secondaryButton } from './styles';

const PREPARE_PDF_MS = 900;

const linkStyles = {
  wrapper: 'flex flex-col items-end gap-0.5',
  button:
    'flex items-center gap-1.5 text-[15px]/4.5 font-medium underline underline-offset-2 disabled:text-muted disabled:no-underline',
};

const buttonStyles = {
  wrapper: 'flex flex-col items-center gap-1.5',
  button: `${secondaryButton} gap-2`,
};

// "link" beside the heading on wider screens; "button" on its own row on a phone.
type PdfLinkProps = { variant: 'link' | 'button' };

// Flow 3. Logged out, it opens the login; the store finishes the download afterwards.
export function PdfLink({ variant }: PdfLinkProps) {
  const styles = variant === 'link' ? linkStyles : buttonStyles;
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
    <div className={styles.wrapper}>
      <button type="button" onClick={handleClick} disabled={isPreparing} className={styles.button}>
        {!isPreparing && <DownloadIcon />}
        {isPreparing ? 'Preparing PDF…' : 'Download PDF'}
      </button>
      {!isLoggedIn && <p className="text-[13px]/4 text-muted">Free with an account</p>}
    </div>
  );
}
