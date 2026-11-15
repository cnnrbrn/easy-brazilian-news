import { useState, type FormEvent } from 'react';

import { FAKE_SERVER_DELAY_MS, useTimers } from '../hooks/use-timers';
import { classNames } from '../lib/format';
import type { LoginReason } from '../state/store';
import { SheetHeader } from './dialog';
import { input, primaryButton, secondaryButton, textLink } from './styles';

const TITLES: Record<LoginReason, string> = {
  pdf: 'Get the free PDF',
  email: 'Get new-episode emails',
  limit: 'Get more translations',
  header: 'Log in',
};

const CODE_LENGTH = 6;
const MAX_WRONG_TRIES = 3;
// Any other code works, so testers can see the error on purpose.
const WRONG_CODE = '000000';
// The prototype's stand-in for the learner's Google account.
const GOOGLE_EMAIL = 'you@gmail.com';

type Step = 'email' | 'code';
type Waiting = 'nothing' | 'google' | 'sending' | 'checking';

function looksLikeEmail(text: string): boolean {
  return /^\S+@\S+\.\S+$/.test(text.trim());
}

function wrongCodeMessage(wrongTries: number): string | null {
  if (wrongTries === 0) return null;
  if (wrongTries >= MAX_WRONG_TRIES) {
    return 'Too many wrong tries, so that code no longer works. Send a new one to try again.';
  }
  const triesLeft = MAX_WRONG_TRIES - wrongTries;
  return `That code is wrong. ${triesLeft} ${triesLeft === 1 ? 'try' : 'tries'} left.`;
}

type LoginFormProps = {
  reason: LoginReason;
  onSuccess: (email: string) => void;
  onClose?: () => void;
};

// One form for logging in and signing up: Google, or an emailed 6-digit code.
export function LoginForm({ reason, onSuccess, onClose }: LoginFormProps) {
  const timers = useTimers();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [wrongTries, setWrongTries] = useState(0);
  const [waiting, setWaiting] = useState<Waiting>('nothing');
  const [notice, setNotice] = useState<string | null>(null);

  const isWaiting = waiting !== 'nothing';
  const hasTooManyTries = wrongTries >= MAX_WRONG_TRIES;

  function continueWithGoogle() {
    setWaiting('google');
    timers.after(FAKE_SERVER_DELAY_MS, () => onSuccess(GOOGLE_EMAIL));
  }

  function sendCode(event: FormEvent) {
    event.preventDefault();
    if (!looksLikeEmail(email)) {
      setEmailError('Enter an email address, like name@example.com.');
      return;
    }
    setEmailError(null);
    setWaiting('sending');
    timers.after(FAKE_SERVER_DELAY_MS, () => {
      setWaiting('nothing');
      setStep('code');
    });
  }

  function resendCode() {
    setWaiting('sending');
    timers.after(FAKE_SERVER_DELAY_MS, () => {
      setWaiting('nothing');
      setCode('');
      setWrongTries(0);
      setNotice(`We sent a new code to ${email.trim()}.`);
    });
  }

  function checkCode(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    setWaiting('checking');
    timers.after(FAKE_SERVER_DELAY_MS, () => {
      setWaiting('nothing');
      if (code === WRONG_CODE) {
        setWrongTries((tries) => tries + 1);
        return;
      }
      onSuccess(email.trim().toLowerCase());
    });
  }

  function changeEmail() {
    setStep('email');
    setCode('');
    setWrongTries(0);
    setNotice(null);
  }

  if (step === 'code') {
    const errorMessage = wrongCodeMessage(wrongTries);

    return (
      <div className="flex flex-col gap-5">
        <SheetHeader
          title="Check your email"
          subtitle={`We sent a 6-digit code to ${email.trim()}. It works for 5 minutes.`}
          onClose={onClose}
        />
        <form onSubmit={checkCode} className="flex flex-col gap-4">
          <CodeInput value={code} onChange={setCode} />
          <p className="text-[13px]/4 text-faint">
            Prototype: no email is sent. Type any 6 digits, or 000000 to see a wrong code.
          </p>
          {errorMessage && (
            <p role="alert" className="text-[15px]/5 font-semibold">
              {errorMessage}
            </p>
          )}
          {notice && <p className="text-[15px]/5">{notice}</p>}
          {hasTooManyTries ? (
            <button
              type="button"
              onClick={resendCode}
              disabled={isWaiting}
              className={primaryButton}
            >
              {waiting === 'sending' ? 'Sending code…' : 'Send a new code'}
            </button>
          ) : (
            <button
              type="submit"
              disabled={isWaiting || code.length !== CODE_LENGTH}
              className={primaryButton}
            >
              {waiting === 'checking' ? 'Checking code…' : 'Log in'}
            </button>
          )}
        </form>
        <div className="flex justify-between text-sm/4.5">
          <button type="button" onClick={resendCode} disabled={isWaiting} className={textLink}>
            {waiting === 'sending' ? 'Sending code…' : 'Resend code'}
          </button>
          <button type="button" onClick={changeEmail} className={textLink}>
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SheetHeader
        title={TITLES[reason]}
        subtitle="Log in or create an account. No password needed."
        onClose={onClose}
      />
      <button
        type="button"
        onClick={continueWithGoogle}
        disabled={isWaiting}
        className={`${secondaryButton} gap-2`}
      >
        <span className="size-4.5 shrink-0 rounded-full bg-box" />
        {waiting === 'google' ? 'Opening Google…' : 'Continue with Google'}
      </button>

      <div className="flex items-center gap-3">
        <div className="h-px grow bg-line-soft" />
        <span className="text-[13px]/4 text-muted">or</span>
        <div className="h-px grow bg-line-soft" />
      </div>

      <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm/4.5 font-medium">Email</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            aria-invalid={emailError !== null}
            className={input}
          />
        </label>
        {emailError && (
          <p role="alert" className="text-sm/5 font-semibold">
            {emailError}
          </p>
        )}
        <button type="submit" disabled={isWaiting} className={primaryButton}>
          {waiting === 'sending' ? 'Sending code…' : 'Email me a code'}
        </button>
      </form>
    </div>
  );
}

type CodeInputProps = { value: string; onChange: (code: string) => void };

// One real input under six drawn boxes, so typing, pasting and the phone's one-time-code
// suggestion all work as normal.
function CodeInput({ value, onChange }: CodeInputProps) {
  const digits = Array.from({ length: CODE_LENGTH }, (_, index) => value[index] ?? '');

  return (
    <div className="relative flex gap-2">
      {digits.map((digit, index) => (
        <div
          key={index}
          className={classNames(
            'flex h-14 w-12 items-center justify-center rounded-md text-[22px]/7',
            digit === '' ? 'border border-line' : 'border-2 border-ink',
            index === value.length && 'border-faint',
          )}
        >
          {digit}
        </div>
      ))}
      <input
        aria-label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={CODE_LENGTH}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        className="absolute inset-0 text-base opacity-0"
      />
    </div>
  );
}
