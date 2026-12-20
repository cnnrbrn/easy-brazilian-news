import { authClient } from '../../lib/auth-client';
import { CodeInput } from './code-input';
import { SubmitButton } from './submit-button';

type CodeStepProps = {
  email: string;
  onSignedIn: () => void;
  onUseDifferentEmail: () => void;
};

export function CodeStep({ email, onSignedIn, onUseDifferentEmail }: CodeStepProps) {
  async function signIn(formData: FormData) {
    const otp = String(formData.get('code') ?? '');
    const { error } = await authClient.signIn.emailOtp({ email, otp });
    if (!error) onSignedIn();
  }

  return (
    <form action={signIn} className="flex flex-col gap-md">
      <CodeInput />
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
