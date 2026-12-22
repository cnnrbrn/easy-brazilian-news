import { type ReactNode, useState } from 'react';

import { CodeStep } from './code-step';
import { EmailStep } from './email-step';

type LoginFormProps = {
  // The email step's heading and intro. The code step always says "Check your email".
  heading: string;
  intro: string;
  // h1 on the /login page, h2 in the pop-up. The pop-up's heading is also smaller.
  headingLevel: 'h1' | 'h2';
  // The pop-up's Close button, beside the heading. Only drawn with h2.
  headerAction?: ReactNode;
  onSignedIn: () => void;
};

// Shared by the /login page and the sign-in pop-up.
export function LoginForm({
  heading,
  intro,
  headingLevel,
  headerAction,
  onSignedIn,
}: LoginFormProps) {
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  // Filled in again after "Use a different email": the usual reason to go back is a typo.
  const [previousEmail, setPreviousEmail] = useState('');

  function goBackToEmailStep(email: string) {
    setPreviousEmail(email);
    setCodeSentTo(null);
  }

  // Two different components in the same place: going back to the email step unmounts the
  // code step, so its typed code is gone without any reset code.
  if (codeSentTo === null) {
    return (
      <div className="flex flex-col gap-md">
        <FormHeader
          heading={heading}
          intro={intro}
          headingLevel={headingLevel}
          headerAction={headerAction}
        />
        <EmailStep previousEmail={previousEmail} onCodeSent={setCodeSentTo} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-md">
      <FormHeader
        heading="Check your email"
        intro={`We sent a 6-digit code to ${codeSentTo}. It works for 5 minutes. Can't find it? Check your spam folder.`}
        headingLevel={headingLevel}
        headerAction={headerAction}
      />
      <CodeStep
        email={codeSentTo}
        onSignedIn={onSignedIn}
        onUseDifferentEmail={() => goBackToEmailStep(codeSentTo)}
      />
    </div>
  );
}

function FormHeader({
  heading,
  intro,
  headingLevel,
  headerAction,
}: Omit<LoginFormProps, 'onSignedIn'>) {
  if (headingLevel === 'h1') {
    return (
      <div className="flex flex-col gap-sm pb-sm">
        <h1 className="font-heading text-[36px]/[40px] font-semibold tracking-tight">{heading}</h1>
        <p className="text-base/base text-muted">{intro}</p>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-md">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-[28px]/[32px] font-semibold">{heading}</h2>
        <p className="text-[15px]/[22px] text-muted">{intro}</p>
      </div>
      {headerAction}
    </div>
  );
}
