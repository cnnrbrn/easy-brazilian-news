import { useState } from 'react';

import { useTimers } from '../hooks/use-timers';
import { openLogin, showToast, useAppState } from '../state/store';
import { DownloadIcon } from './icons';
import { secondaryButton } from './styles';

const PREPARE_PDF_MS = 900;

// An outlined button on every screen: in testing, a link beside the heading was missed.
// The note sits to the left of the button.
const besideHeadingStyles = {
  wrapper: 'flex flex-row-reverse items-center gap-3',
  button:
    'flex h-10 items-center gap-2 rounded-md border-[1.5px] border-ink pr-4 pl-3.5 text-[15px]/4.5 font-medium disabled:border-line disabled:text-muted',
};

const fullWidthStyles = {
  wrapper: 'flex flex-col items-center gap-1.5',
  button: `${secondaryButton} gap-2`,
};

// Beside the heading on wider screens; full width on its own row on a phone.
type PdfLinkProps = { variant: 'beside-heading' | 'full-width' };

// Flow 3. Logged out, it opens the login; the store finishes the download afterwards.
export function PdfLink({ variant }: PdfLinkProps) {
  const styles = variant === 'beside-heading' ? besideHeadingStyles : fullWidthStyles;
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
