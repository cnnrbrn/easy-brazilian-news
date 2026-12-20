import { useActionState, useId } from 'react';

import { authClient } from '../lib/auth-client';

type EmailStepState = { sentTo: string | null };

async function sendCode(_previous: EmailStepState, formData: FormData): Promise<EmailStepState> {
  const email = String(formData.get('email') ?? '');
  const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
  if (error) return { sentTo: null };
  return { sentTo: email };
}

// Shared by the /login page and the sign-in pop-up, so it has no heading of its own.
export function LoginForm() {
  // The pop-up can open on a page that already has a form, so the ids can't be fixed strings.
  const emailId = useId();
  const [state, sendCodeAction, isSending] = useActionState(sendCode, { sentTo: null });

  if (state.sentTo !== null) {
    return (
      <p className="text-base/base">
        We sent a 6-digit code to {state.sentTo}. It works for 5 minutes.
      </p>
    );
  }

  return (
    <form action={sendCodeAction} className="flex flex-col gap-md">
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
          placeholder="you@example.com"
          className="h-12 rounded-md border border-field bg-bg px-3.5 text-base/sm placeholder:text-muted"
        />
      </div>
      <button
        type="submit"
        disabled={isSending}
        className="h-12 rounded-md bg-text text-base/sm font-semibold text-bg disabled:opacity-60"
      >
        {isSending ? 'Sending code…' : 'Email me a code'}
      </button>
    </form>
  );
}
