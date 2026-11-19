import type { Explanation } from '../hooks/use-explanation';
import { DAILY_LIMITS } from '../lib/limits';
import { openLogin, useAppState } from '../state/store';
import { ArrowToLineIcon, PlayIcon } from './icons';
import { primaryButton, secondaryButton, sectionLabel, smallButton } from './styles';

type ExplanationPanelProps = {
  explanation: Explanation;
  onPlayFromHere: () => void;
  // Only the phone and tablet sheet has Close: it covers the transcript. On desktop the panel
  // covers nothing, and the next click replaces it.
  onClose?: () => void;
};

// The same content in the desktop side panel and the phone and tablet bottom sheet.
// The selected text and "Play from here" show at once; only the translations wait.
export function ExplanationPanel({ explanation, onPlayFromHere, onClose }: ExplanationPanelProps) {
  const isLoggedIn = useAppState((current) => current.userEmail !== null);
  const { glossStatus, contextStatus, translation, selectedText, canStartPhrase } = explanation;

  const header = (
    <div className="flex items-center justify-between">
      <p className={sectionLabel}>EXPLANATION</p>
      {onClose !== undefined && (
        <button type="button" onClick={onClose} className={smallButton}>
          Close
        </button>
      )}
    </div>
  );

  if (glossStatus === 'blocked') {
    return (
      <div className="flex flex-col gap-3.5">
        {header}
        {isLoggedIn ? (
          <LoggedInLimit />
        ) : (
          <LoggedOutLimit
            message={`You've used today's ${DAILY_LIMITS.loggedOut.glosses} free translations. Log in for ${DAILY_LIMITS.loggedIn.glosses} a day. It's free.`}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {header}
      <p className="text-[22px]/7 font-bold lg:text-2xl/7.5">{selectedText}</p>

      {glossStatus === 'loading' ? (
        <div className="h-3.5 w-[60%] animate-pulse rounded-sm bg-line-soft" />
      ) : (
        <p className="text-base/5 text-muted">{translation.gloss}</p>
      )}

      {canStartPhrase && (
        <p className="flex items-center gap-2.5 rounded-md bg-line-soft/60 px-3 py-2.5 text-sm/4.5">
          <ArrowToLineIcon />
          <span className="lg:hidden">Part of a phrase? Tap its last word.</span>
          <span className="max-lg:hidden">Part of a phrase? Click its last word.</span>
        </p>
      )}

      <button type="button" onClick={onPlayFromHere} className={`${secondaryButton} gap-2`}>
        <PlayIcon />
        Play from here
      </button>

      <div className="h-px bg-line" />

      {contextStatus === 'loading' && (
        <div className="flex flex-col gap-2.5">
          <div className="h-3.5 w-full animate-pulse rounded-sm bg-line-soft" />
          <div className="h-3.5 w-[85%] animate-pulse rounded-sm bg-line-soft" />
          <div className="h-3.5 w-[60%] animate-pulse rounded-sm bg-line-soft" />
        </div>
      )}
      {contextStatus === 'ready' &&
        translation.context.map((paragraph) => (
          <p key={paragraph} className="text-[15px]/5">
            {paragraph}
          </p>
        ))}
      {contextStatus === 'blocked' &&
        (isLoggedIn ? (
          <LoggedInLimit />
        ) : (
          <LoggedOutLimit
            message={`You've used today's ${DAILY_LIMITS.loggedOut.contexts} free context translations. Log in for ${DAILY_LIMITS.loggedIn.contexts} a day. It's free.`}
          />
        ))}
    </div>
  );
}

function LoggedOutLimit({ message }: { message: string }) {
  return (
    <>
      <p className="text-[15px]/5 font-semibold">{message}</p>
      <button type="button" onClick={() => openLogin('limit')} className={primaryButton}>
        Log in
      </button>
    </>
  );
}

function LoggedInLimit() {
  return (
    <>
      <p className="text-[15px]/5 font-semibold">
        You've used today's translations. More tomorrow.
      </p>
      <p className="text-sm/5 text-muted">The video and transcript still work as normal.</p>
    </>
  );
}
