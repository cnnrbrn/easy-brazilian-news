import { useState, type FormEvent } from 'react';

import { FAKE_SERVER_DELAY_MS, useTimers } from '../hooks/use-timers';
import {
  answerEmailQuestion,
  closeFeedback,
  closeLogin,
  completeLogin,
  useAppState,
  type LoginReason,
} from '../state/store';
import { Sheet, SheetHeader } from './dialog';
import { CheckIcon } from './icons';
import { LoginForm } from './login-form';
import { input, primaryButton, secondaryButton } from './styles';

// Dialogs opened from many places, rendered once at the root and driven by the store.
export function AppDialogs() {
  const loginReason = useAppState((current) => current.loginReason);
  const emailQuestionReason = useAppState((current) => current.emailQuestionReason);
  const isFeedbackOpen = useAppState((current) => current.isFeedbackOpen);

  return (
    <>
      {loginReason !== null && <LoginDialog reason={loginReason} />}
      {emailQuestionReason !== null && <EmailQuestionDialog reason={emailQuestionReason} />}
      {isFeedbackOpen && <FeedbackDialog />}
    </>
  );
}

function LoginDialog({ reason }: { reason: LoginReason }) {
  return (
    <Sheet label="Log in" onClose={closeLogin}>
      <LoginForm
        reason={reason}
        onSuccess={(email) => completeLogin(email, reason)}
        onClose={closeLogin}
      />
    </Sheet>
  );
}

// Asked once, straight after a new account is created.
function EmailQuestionDialog({ reason }: { reason: LoginReason }) {
  return (
    <Sheet label="New-episode emails" onClose={() => answerEmailQuestion(false)}>
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-[15px]/4.5">
          <CheckIcon />
          {reason === 'pdf' ? 'Account created. Your PDF is downloading.' : 'Account created.'}
        </p>
        <h2 className="text-[22px]/7 font-bold">Want an email when a new episode is out?</h2>
        <p className="text-[15px]/5 text-muted">
          About two a week. You can change this in your account.
        </p>
        <button type="button" onClick={() => answerEmailQuestion(true)} className={primaryButton}>
          Yes, email me
        </button>
        <button
          type="button"
          onClick={() => answerEmailQuestion(false)}
          className={secondaryButton}
        >
          No thanks
        </button>
      </div>
    </Sheet>
  );
}

function FeedbackDialog() {
  const timers = useTimers();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  function send(event: FormEvent) {
    event.preventDefault();
    setIsSending(true);
    timers.after(FAKE_SERVER_DELAY_MS, () => {
      setIsSending(false);
      setIsSent(true);
    });
  }

  if (isSent) {
    return (
      <Sheet label="Send feedback" onClose={closeFeedback}>
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-2 text-[22px]/7 font-bold">
            <CheckIcon />
            Thanks, sent.
          </p>
          <button type="button" onClick={closeFeedback} className={secondaryButton}>
            Close
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet label="Send feedback" onClose={closeFeedback}>
      <form onSubmit={send} className="flex flex-col gap-3.5">
        <SheetHeader
          title="Send feedback"
          subtitle="What worked, what didn't, what you'd like next."
          onClose={closeFeedback}
        />
        <textarea
          aria-label="Your message"
          required
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Your message"
          className="h-30 rounded-md border border-line p-3 text-[15px]/5 placeholder:text-muted"
        />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm/4.5 font-semibold">Email, if you'd like a reply (optional)</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            className={input}
          />
        </label>
        <button
          type="submit"
          disabled={isSending || message.trim() === ''}
          className={primaryButton}
        >
          {isSending ? 'Sending…' : 'Send'}
        </button>
      </form>
    </Sheet>
  );
}
