import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import { useActionState, useEffect, useId, useRef, useState, useTransition } from 'react';

import { authClient } from '../../lib/auth-client';
import { CodeInput } from './code-input';
import { TOO_MANY_CODES_FOR_EMAIL_MESSAGE } from './messages';
import { SubmitButton } from './submit-button';

// Better Auth's default allowedAttempts. It doesn't say how many tries are left, so we count.
const ALLOWED_TRIES = 3;
const TOO_MANY_TRIES =
  'Too many wrong tries, so that code no longer works. Send a new one to try again.';

// needsNewCode: the code is expired or used up, so the form sends a new one instead.
// newCodesSent: codes sent from this step. Each one empties the boxes and restarts the cooldown.
type CodeCheck = {
  wrongTries: number;
  errorMessage: string | null;
  needsNewCode: boolean;
  newCodesSent: number;
};

// Better Auth allows 3 codes a minute per IP, so a minute's wait never runs into its limit.
const RESEND_COOLDOWN_SECONDS = 60;

// The "Resend code" link isn't a submit button, so it sends the action this by hand.
const RESEND_REQUEST = new FormData();
RESEND_REQUEST.set('intent', 'resend');

type CodeStepProps = {
  email: string;
  onSignedIn: () => void;
  onUseDifferentEmail: () => void;
};

export function CodeStep({ email, onSignedIn, onUseDifferentEmail }: CodeStepProps) {
  const errorId = useId();

  async function checkCode(previous: CodeCheck, formData: FormData): Promise<CodeCheck> {
    const otp = String(formData.get('code') ?? '');
    const { error } = await authClient.signIn.emailOtp({ email, otp });

    if (!error) {
      onSignedIn();
      return {
        wrongTries: previous.wrongTries,
        errorMessage: null,
        needsNewCode: false,
        newCodesSent: previous.newCodesSent,
      };
    }

    if (error.code === 'INVALID_OTP') {
      const wrongTries = previous.wrongTries + 1;
      const triesLeft = ALLOWED_TRIES - wrongTries;
      // Once the tries are used up the server deletes the code and answers INVALID_OTP again.
      if (triesLeft <= 0) {
        return {
          wrongTries,
          errorMessage: TOO_MANY_TRIES,
          needsNewCode: true,
          newCodesSent: previous.newCodesSent,
        };
      }
      const triesWord = triesLeft === 1 ? 'try' : 'tries';
      return {
        wrongTries,
        errorMessage: `That code is wrong. ${triesLeft} ${triesWord} left.`,
        needsNewCode: false,
        newCodesSent: previous.newCodesSent,
      };
    }

    if (error.code === 'OTP_EXPIRED') {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: 'That code has expired. Codes work for 5 minutes.',
        needsNewCode: true,
        newCodesSent: previous.newCodesSent,
      };
    }

    if (error.code === 'TOO_MANY_ATTEMPTS') {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: TOO_MANY_TRIES,
        needsNewCode: true,
        newCodesSent: previous.newCodesSent,
      };
    }

    // Better Auth's rate limit: 3 checks a minute per IP, so a fast 4th check lands here. The
    // server never saw the code, so it isn't a wrong try and the code still works.
    if (error.status === 429) {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: "You've tried a lot of codes in a short time. Wait a minute, then try again.",
        needsNewCode: false,
        newCodesSent: previous.newCodesSent,
      };
    }

    return {
      wrongTries: previous.wrongTries,
      errorMessage: "We couldn't check the code. Check your connection and try again.",
      needsNewCode: false,
      newCodesSent: previous.newCodesSent,
    };
  }

  async function sendNewCode(previous: CodeCheck): Promise<CodeCheck> {
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });

    if (error) {
      const errorMessage =
        error.code === TOO_MANY_CODES_FOR_EMAIL_ERROR
          ? TOO_MANY_CODES_FOR_EMAIL_MESSAGE
          : "We couldn't send a new code. Wait a minute and try again.";
      // From the "Resend code" link the old code still works, so the boxes stay.
      return {
        wrongTries: previous.wrongTries,
        errorMessage,
        needsNewCode: previous.needsNewCode,
        newCodesSent: previous.newCodesSent,
      };
    }

    // A new code gets a fresh set of tries.
    return {
      wrongTries: 0,
      errorMessage: null,
      needsNewCode: false,
      newCodesSent: previous.newCodesSent + 1,
    };
  }

  // One form, three ways in: "Log in", "Send a new code" (only once the code is dead) and the
  // "Resend code" link.
  async function handleSubmit(previous: CodeCheck, formData: FormData): Promise<CodeCheck> {
    const wantsNewCode = previous.needsNewCode || formData.get('intent') === 'resend';
    if (wantsNewCode) return sendNewCode(previous);
    return checkCode(previous, formData);
  }

  const [codeCheck, formAction] = useActionState(handleSubmit, {
    wrongTries: 0,
    errorMessage: null,
    needsNewCode: false,
    newCodesSent: 0,
  });

  const codeInputRef = useRef<HTMLInputElement>(null);

  // After an error the digits are selected, so the next code types over them. Runs on codeCheck,
  // not on the error: a second wrong code keeps the same error id but is a new codeCheck.
  useEffect(() => {
    const codeInput = codeInputRef.current;
    if (codeCheck.errorMessage === null || codeInput === null) return;
    codeInput.focus();
    codeInput.select();
  }, [codeCheck]);

  // Its own transition, so only the link says "Sending…". A submit button would set the form's
  // pending state, and the "Log in" button would say "Checking code…".
  const [isResending, startResending] = useTransition();

  function resendCode() {
    startResending(() => formAction(RESEND_REQUEST));
  }

  return (
    <form action={formAction} className="flex flex-col gap-md">
      {/* Hidden once the code is dead. A new key after each new code mounts it again, empty. */}
      {!codeCheck.needsNewCode && (
        <CodeInput
          key={codeCheck.newCodesSent}
          ref={codeInputRef}
          errorId={codeCheck.errorMessage === null ? undefined : errorId}
        />
      )}
      {codeCheck.errorMessage !== null && (
        <p id={errorId} role="alert" className="text-[15px]/sm font-medium text-error">
          {codeCheck.errorMessage}
        </p>
      )}
      {/* Only right after a new code: any try after it sets an error message or signs in. */}
      {codeCheck.newCodesSent > 0 && codeCheck.errorMessage === null && (
        <p role="status" className="text-[15px]/sm text-muted">
          We sent a new code.
        </p>
      )}
      {codeCheck.needsNewCode ? (
        <SubmitButton pendingText="Sending code…">Send a new code</SubmitButton>
      ) : (
        <SubmitButton pendingText="Checking code…">Log in</SubmitButton>
      )}
      <div className="flex justify-between">
        {/* Once the code is dead, the big button already sends a new one. */}
        {!codeCheck.needsNewCode && (
          // A new key after each new code mounts it again, so its countdown starts over.
          <ResendCodeButton
            key={codeCheck.newCodesSent}
            isSending={isResending}
            onClick={resendCode}
          />
        )}
        <button
          type="button"
          onClick={onUseDifferentEmail}
          className="text-[15px]/sm font-medium text-link underline"
        >
          Use a different email
        </button>
      </div>
    </form>
  );
}

// Locked for a minute when it mounts: the code step opens right after a code was sent.
function ResendCodeButton({ isSending, onClick }: { isSending: boolean; onClick: () => void }) {
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const isCoolingDown = secondsLeft > 0;

  useEffect(() => {
    if (!isCoolingDown) return;
    const intervalId = setInterval(() => {
      setSecondsLeft((seconds) => seconds - 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [isCoolingDown]);

  function buttonText() {
    if (isCoolingDown) return `Resend code in ${secondsLeft}s`;
    if (isSending) return 'Sending…';
    return 'Resend code';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isCoolingDown || isSending}
      className="text-[15px]/sm font-medium text-link underline disabled:text-muted disabled:no-underline"
    >
      {buttonText()}
    </button>
  );
}
