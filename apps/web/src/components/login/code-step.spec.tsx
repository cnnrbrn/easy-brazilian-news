import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CodeStep } from './code-step';

// vi.mock runs before the imports, so the fakes it uses must be made with vi.hoisted.
const auth = vi.hoisted(() => ({
  checkCode: vi.fn(),
  sendCode: vi.fn(),
}));

vi.mock('../../lib/auth-client', () => ({
  authClient: {
    signIn: { emailOtp: auth.checkCode },
    emailOtp: { sendVerificationOtp: auth.sendCode },
  },
}));

const EMAIL = 'ana@example.com';
const WRONG_CODE = { error: { code: 'INVALID_OTP' } };
const EXPIRED_CODE = { error: { code: 'OTP_EXPIRED' } };
const NO_ERROR = { error: null };

function renderCodeStep() {
  const onSignedIn = vi.fn();
  render(<CodeStep email={EMAIL} onSignedIn={onSignedIn} onUseDifferentEmail={vi.fn()} />);
  return { user: userEvent.setup({ advanceTimers: vi.advanceTimersByTime }), onSignedIn };
}

// The "Resend code" link is locked for a minute after each code.
function waitOutResendCooldown() {
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
}

async function submitCode(user: ReturnType<typeof userEvent.setup>, code: string) {
  const input = screen.getByLabelText('Code');
  await user.clear(input);
  await user.type(input, code);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('CodeStep', () => {
  beforeEach(() => {
    // shouldAdvanceTime: findBy* polls with timers, so the fake clock must still move on its own.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    auth.checkCode.mockReset();
    auth.sendCode.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('signs in with the right code', async () => {
    auth.checkCode.mockResolvedValue(NO_ERROR);
    const { user, onSignedIn } = renderCodeStep();

    await submitCode(user, '123456');

    expect(auth.checkCode).toHaveBeenCalledWith({ email: EMAIL, otp: '123456' });
    expect(onSignedIn).toHaveBeenCalled();
  });

  it('counts down the tries left on each wrong code', async () => {
    auth.checkCode.mockResolvedValue(WRONG_CODE);
    const { user } = renderCodeStep();

    await submitCode(user, '111111');
    expect(await screen.findByText('That code is wrong. 2 tries left.')).toBeInTheDocument();

    await submitCode(user, '222222');
    expect(await screen.findByText('That code is wrong. 1 try left.')).toBeInTheDocument();
  });

  it('asks for a new code after the third wrong code', async () => {
    auth.checkCode.mockResolvedValue(WRONG_CODE);
    const { user } = renderCodeStep();

    await submitCode(user, '111111');
    await submitCode(user, '222222');
    await submitCode(user, '333333');

    expect(await screen.findByText(/Too many wrong tries/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a new code' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
  });

  it('asks for a new code when the code has expired', async () => {
    auth.checkCode.mockResolvedValue(EXPIRED_CODE);
    const { user } = renderCodeStep();

    await submitCode(user, '123456');

    expect(await screen.findByText(/That code has expired/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a new code' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
  });

  it('sends a new code to the same email and gives 3 fresh tries', async () => {
    auth.checkCode.mockResolvedValue(WRONG_CODE);
    auth.sendCode.mockResolvedValue(NO_ERROR);
    const { user } = renderCodeStep();

    await submitCode(user, '111111');
    await submitCode(user, '222222');
    await submitCode(user, '333333');
    await user.click(await screen.findByRole('button', { name: 'Send a new code' }));

    expect(auth.sendCode).toHaveBeenCalledWith({ email: EMAIL, type: 'sign-in' });
    expect(await screen.findByLabelText('Code')).toHaveValue('');

    // If the old count carried over, this would be "Too many wrong tries" instead.
    await submitCode(user, '444444');
    expect(await screen.findByText('That code is wrong. 2 tries left.')).toBeInTheDocument();
  });

  it('asks to wait when too many codes were checked in a minute, without using up a try', async () => {
    auth.checkCode
      .mockResolvedValueOnce(WRONG_CODE)
      .mockResolvedValueOnce({ error: { status: 429 } })
      .mockResolvedValueOnce(WRONG_CODE);
    const { user } = renderCodeStep();

    await submitCode(user, '111111');
    await submitCode(user, '222222');
    expect(await screen.findByText(/You've tried a lot of codes/)).toBeInTheDocument();

    // If the 429 counted as a wrong try, this would say "0 tries left" or "Too many wrong tries".
    await submitCode(user, '333333');
    expect(await screen.findByText('That code is wrong. 1 try left.')).toBeInTheDocument();
  });

  it('locks the "Resend code" link for a minute after the code was sent', async () => {
    renderCodeStep();

    expect(screen.getByRole('button', { name: 'Resend code in 60s' })).toBeDisabled();

    waitOutResendCooldown();
    expect(screen.getByRole('button', { name: 'Resend code' })).toBeEnabled();
  });

  it('sends a new code from the "Resend code" link, empties the boxes and locks the link again', async () => {
    auth.checkCode.mockResolvedValue(WRONG_CODE);
    auth.sendCode.mockResolvedValue(NO_ERROR);
    const { user } = renderCodeStep();

    await submitCode(user, '111111');
    waitOutResendCooldown();
    await user.click(screen.getByRole('button', { name: 'Resend code' }));

    expect(auth.sendCode).toHaveBeenCalledWith({ email: EMAIL, type: 'sign-in' });
    expect(await screen.findByText('We sent a new code.')).toBeInTheDocument();
    expect(screen.getByLabelText('Code')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Resend code in 60s' })).toBeDisabled();
    expect(auth.checkCode).toHaveBeenCalledTimes(1);

    await submitCode(user, '222222');
    expect(await screen.findByText('That code is wrong. 2 tries left.')).toBeInTheDocument();
  });

  it('keeps the code boxes when the "Resend code" link fails to send', async () => {
    auth.sendCode.mockResolvedValue({ error: { status: 429 } });
    const { user } = renderCodeStep();

    waitOutResendCooldown();
    await user.click(screen.getByRole('button', { name: 'Resend code' }));

    expect(await screen.findByText(/We couldn't send a new code/)).toBeInTheDocument();
    expect(screen.getByLabelText('Code')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });

  it('asks to wait an hour when "Resend code" hits the limit for this email', async () => {
    auth.sendCode.mockResolvedValue({
      error: { status: 429, code: TOO_MANY_CODES_FOR_EMAIL_ERROR },
    });
    const { user } = renderCodeStep();

    waitOutResendCooldown();
    await user.click(screen.getByRole('button', { name: 'Resend code' }));

    expect(await screen.findByText(/Try again in an hour/)).toBeInTheDocument();
  });

  it('keeps the send button when a new code fails to send', async () => {
    auth.checkCode.mockResolvedValue(EXPIRED_CODE);
    auth.sendCode.mockResolvedValue({ error: { code: 'TOO_MANY_REQUESTS' } });
    const { user } = renderCodeStep();

    await submitCode(user, '123456');
    await user.click(await screen.findByRole('button', { name: 'Send a new code' }));

    expect(await screen.findByText(/We couldn't send a new code/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a new code' })).toBeInTheDocument();
  });
});
