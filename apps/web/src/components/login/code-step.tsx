import { useId } from 'react';

import { authClient } from '../../lib/auth-client';
import { SubmitButton } from './submit-button';

type CodeStepProps = {
  email: string;
  onSignedIn: () => void;
  onUseDifferentEmail: () => void;
};

export function CodeStep({ email, onSignedIn, onUseDifferentEmail }: CodeStepProps) {
  const codeId = useId();

  async function signIn(formData: FormData) {
    const otp = String(formData.get('code') ?? '');
    const { error } = await authClient.signIn.emailOtp({ email, otp });
    if (!error) onSignedIn();
  }

  return (
    <form action={signIn} className="flex flex-col gap-md">
      <div className="flex flex-col gap-sm">
        <label htmlFor={codeId} className="text-[15px]/[18px] font-medium">
          Code
        </label>
        <input
          id={codeId}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          className="h-12 rounded-md border border-field bg-bg px-3.5 text-base/sm"
        />
      </div>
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
