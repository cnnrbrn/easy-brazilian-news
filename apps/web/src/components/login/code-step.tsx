import { useActionState, useId } from 'react';

import { authClient } from '../../lib/auth-client';
import { CodeInput } from './code-input';
import { SubmitButton } from './submit-button';

// Better Auth's default allowedAttempts. It doesn't say how many tries are left, so we count.
const ALLOWED_TRIES = 3;
const TOO_MANY_TRIES =
  'Too many wrong tries, so that code no longer works. Send a new one to try again.';

// needsNewCode: the code is expired or used up, so the form sends a new one instead.
type CodeCheck = { wrongTries: number; errorMessage: string | null; needsNewCode: boolean };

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
      return { wrongTries: previous.wrongTries, errorMessage: null, needsNewCode: false };
    }

    if (error.code === 'INVALID_OTP') {
      const wrongTries = previous.wrongTries + 1;
      const triesLeft = ALLOWED_TRIES - wrongTries;
      // Once the tries are used up the server deletes the code and answers INVALID_OTP again.
      if (triesLeft <= 0) return { wrongTries, errorMessage: TOO_MANY_TRIES, needsNewCode: true };
      const triesWord = triesLeft === 1 ? 'try' : 'tries';
      return {
        wrongTries,
        errorMessage: `That code is wrong. ${triesLeft} ${triesWord} left.`,
        needsNewCode: false,
      };
    }

    if (error.code === 'OTP_EXPIRED') {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: 'That code has expired. Codes work for 5 minutes.',
        needsNewCode: true,
      };
    }

    if (error.code === 'TOO_MANY_ATTEMPTS') {
      return { wrongTries: previous.wrongTries, errorMessage: TOO_MANY_TRIES, needsNewCode: true };
    }

    return {
      wrongTries: previous.wrongTries,
      errorMessage: "We couldn't check the code. Check your connection and try again.",
      needsNewCode: false,
    };
  }

  async function sendNewCode(previous: CodeCheck): Promise<CodeCheck> {
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });

    if (error) {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: "We couldn't send a new code. Wait a minute and try again.",
        needsNewCode: true,
      };
    }

    // A new code gets a fresh set of tries.
    return { wrongTries: 0, errorMessage: null, needsNewCode: false };
  }

  // One form, two jobs: the only submit button is "Log in" or "Send a new code", never both.
  async function handleSubmit(previous: CodeCheck, formData: FormData): Promise<CodeCheck> {
    if (previous.needsNewCode) return sendNewCode(previous);
    return checkCode(previous, formData);
  }

  const [codeCheck, formAction] = useActionState(handleSubmit, {
    wrongTries: 0,
    errorMessage: null,
    needsNewCode: false,
  });

  return (
    <form action={formAction} className="flex flex-col gap-md">
      {/* Hidden once the code is dead. Showing it again mounts a new, empty CodeInput. */}
      {!codeCheck.needsNewCode && (
        <CodeInput errorId={codeCheck.errorMessage === null ? undefined : errorId} />
      )}
      {codeCheck.errorMessage !== null && (
        <p id={errorId} role="alert" className="text-[15px]/sm font-medium text-error">
          {codeCheck.errorMessage}
        </p>
      )}
      {codeCheck.needsNewCode ? (
        <SubmitButton pendingText="Sending code…">Send a new code</SubmitButton>
      ) : (
        <SubmitButton pendingText="Checking code…">Log in</SubmitButton>
      )}
      <button
        type="button"
        onClick={onUseDifferentEmail}
        className="self-end text-[15px]/sm font-medium text-link underline"
      >
        Use a different email
      </button>
    </form>
  );
}
