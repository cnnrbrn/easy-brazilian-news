import { useId } from 'react';

import { authClient } from '../../lib/auth-client';
import { SubmitButton } from './submit-button';

export function EmailStep({ onCodeSent }: { onCodeSent: (email: string) => void }) {
  // The pop-up can open on a page that already has a form, so the ids can't be fixed strings.
  const emailId = useId();

  async function sendCode(formData: FormData) {
    const email = String(formData.get('email') ?? '');
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
    if (!error) onCodeSent(email);
  }

  return (
    <form action={sendCode} className="flex flex-col gap-md">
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
      <SubmitButton pendingText="Sending code…">Email me a code</SubmitButton>
    </form>
  );
}
