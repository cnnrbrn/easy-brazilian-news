import { useActionState, useId } from 'react';

import { authClient } from '../../lib/auth-client';
import { CodeInput } from './code-input';
import { SubmitButton } from './submit-button';

// Better Auth's default allowedAttempts. It doesn't say how many tries are left, so we count.
const ALLOWED_TRIES = 3;
const TOO_MANY_TRIES =
  'Too many wrong tries, so that code no longer works. Send a new one to try again.';

type CodeCheck = { wrongTries: number; errorMessage: string | null };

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
      return { wrongTries: previous.wrongTries, errorMessage: null };
    }

    if (error.code === 'INVALID_OTP') {
      const wrongTries = previous.wrongTries + 1;
      const triesLeft = ALLOWED_TRIES - wrongTries;
      // Once the tries are used up the server deletes the code and answers INVALID_OTP again.
      if (triesLeft <= 0) return { wrongTries, errorMessage: TOO_MANY_TRIES };
      const triesWord = triesLeft === 1 ? 'try' : 'tries';
      return { wrongTries, errorMessage: `That code is wrong. ${triesLeft} ${triesWord} left.` };
    }

    if (error.code === 'OTP_EXPIRED') {
      return {
        wrongTries: previous.wrongTries,
        errorMessage: 'That code has expired. Codes work for 5 minutes.',
      };
    }

    if (error.code === 'TOO_MANY_ATTEMPTS') {
      return { wrongTries: previous.wrongTries, errorMessage: TOO_MANY_TRIES };
    }

    return {
      wrongTries: previous.wrongTries,
      errorMessage: "We couldn't check the code. Check your connection and try again.",
    };
  }

  const [codeCheck, formAction] = useActionState(checkCode, {
    wrongTries: 0,
    errorMessage: null,
  });

  return (
    <form action={formAction} className="flex flex-col gap-md">
      <CodeInput errorId={codeCheck.errorMessage === null ? undefined : errorId} />
      {codeCheck.errorMessage !== null && (
        <p id={errorId} role="alert" className="text-[15px]/sm font-medium text-error">
          {codeCheck.errorMessage}
        </p>
      )}
      <SubmitButton pendingText="Checking code…">Log in</SubmitButton>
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
