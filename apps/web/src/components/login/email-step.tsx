import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import { useActionState, useId } from 'react';

import { authClient } from '../../lib/auth-client';
import { TOO_MANY_CODES_FOR_EMAIL_MESSAGE } from './messages';
import { SubmitButton } from './submit-button';

// email: put back in the field, because React empties a form's fields after its action runs.
type SendResult = { email: string; errorMessage: string | null; emailIsInvalid: boolean };

type EmailStepProps = {
  // The email from before "Use a different email", or '' on the first visit.
  previousEmail: string;
  onCodeSent: (email: string) => void;
};

export function EmailStep({ previousEmail, onCodeSent }: EmailStepProps) {
  // The pop-up can open on a page that already has a form, so the ids can't be fixed strings.
  const emailId = useId();
  const errorId = useId();

  async function sendCode(_previous: SendResult, formData: FormData): Promise<SendResult> {
    const email = String(formData.get('email') ?? '');
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });

    if (!error) {
      onCodeSent(email);
      return { email, errorMessage: null, emailIsInvalid: false };
    }

    if (error.code === 'INVALID_EMAIL') {
      return {
        email,
        errorMessage: 'Enter an email address, like name@example.com.',
        emailIsInvalid: true,
      };
    }

    // Checked before the plain 429 below, which it would otherwise match.
    if (error.code === TOO_MANY_CODES_FOR_EMAIL_ERROR) {
      return { email, errorMessage: TOO_MANY_CODES_FOR_EMAIL_MESSAGE, emailIsInvalid: false };
    }

    // Better Auth's rate limit answers 429 with no error code.
    if (error.status === 429) {
      return {
        email,
        errorMessage: "You've asked for a lot of codes. Wait a minute, then try again.",
        emailIsInvalid: false,
      };
    }

    return {
      email,
      errorMessage: "We couldn't send the code. Check your connection and try again.",
      emailIsInvalid: false,
    };
  }

  const [sendResult, formAction] = useActionState(sendCode, {
    email: previousEmail,
    errorMessage: null,
    emailIsInvalid: false,
  });

  const fieldBorderClass = sendResult.emailIsInvalid
    ? 'border-2 border-error'
    : 'border border-field';

  return (
    // noValidate: the server checks the email, so every error shows the same way. The browser's
    // own check would also let "ana@example" through.
    <form action={formAction} noValidate className="flex flex-col gap-md">
      <div className="flex flex-col gap-sm">
        <label htmlFor={emailId} className="text-[15px]/[18px] font-medium">
          Email
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={sendResult.email}
          // Only when coming back: the "Use a different email" button is gone, so focus would
          // fall to the page and a keyboard user would start again from the top.
          autoFocus={previousEmail !== ''}
          placeholder="you@example.com"
          aria-invalid={sendResult.emailIsInvalid}
          aria-describedby={sendResult.errorMessage === null ? undefined : errorId}
          className={`h-12 rounded-md bg-bg px-3.5 text-base/sm placeholder:text-muted ${fieldBorderClass}`}
        />
        {sendResult.errorMessage !== null && (
          <p id={errorId} role="alert" className="text-[15px]/sm font-medium text-error">
            {sendResult.errorMessage}
          </p>
        )}
      </div>
      <SubmitButton pendingText="Sending code…">Email me a code</SubmitButton>
    </form>
  );
}
