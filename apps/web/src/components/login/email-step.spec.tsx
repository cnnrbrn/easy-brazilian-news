import { TOO_MANY_CODES_FOR_EMAIL_ERROR } from '@ebn/contracts';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmailStep } from './email-step';

// vi.mock runs before the imports, so the fake it uses must be made with vi.hoisted.
const sendCode = vi.hoisted(() => vi.fn());

vi.mock('../../lib/auth-client', () => ({
  authClient: { emailOtp: { sendVerificationOtp: sendCode } },
}));

function renderEmailStep() {
  const onCodeSent = vi.fn();
  render(<EmailStep previousEmail="" onCodeSent={onCodeSent} />);
  return { user: userEvent.setup(), onCodeSent };
}

async function submitEmail(user: ReturnType<typeof userEvent.setup>, email: string) {
  await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Email me a code' }));
}

describe('EmailStep', () => {
  beforeEach(() => {
    sendCode.mockReset();
  });

  it('sends a code and moves on to the code step', async () => {
    sendCode.mockResolvedValue({ error: null });
    const { user, onCodeSent } = renderEmailStep();

    await submitEmail(user, 'ana@example.com');

    expect(sendCode).toHaveBeenCalledWith({ email: 'ana@example.com', type: 'sign-in' });
    expect(onCodeSent).toHaveBeenCalledWith('ana@example.com');
  });

  it('marks the field when the email is not valid, and keeps what was typed', async () => {
    sendCode.mockResolvedValue({ error: { code: 'INVALID_EMAIL', status: 400 } });
    const { user, onCodeSent } = renderEmailStep();

    await submitEmail(user, 'ana@example');

    expect(await screen.findByText(/Enter an email address/)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example');
    expect(onCodeSent).not.toHaveBeenCalled();
  });

  it('asks to wait when too many codes were asked for', async () => {
    sendCode.mockResolvedValue({ error: { status: 429 } });
    const { user } = renderEmailStep();

    await submitEmail(user, 'ana@example.com');

    expect(await screen.findByText(/You've asked for a lot of codes/)).toBeInTheDocument();
  });

  it('asks to wait an hour when this email has had too many codes', async () => {
    sendCode.mockResolvedValue({ error: { status: 429, code: TOO_MANY_CODES_FOR_EMAIL_ERROR } });
    const { user } = renderEmailStep();

    await submitEmail(user, 'ana@example.com');

    expect(await screen.findByText(/Try again in an hour/)).toBeInTheDocument();
  });
});
