import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { LoginForm } from './login-form';

// vi.mock runs before the imports, so the fake it uses must be made with vi.hoisted.
const sendCode = vi.hoisted(() => vi.fn());

vi.mock('../../lib/auth-client', () => ({
  authClient: { emailOtp: { sendVerificationOtp: sendCode }, signIn: { emailOtp: vi.fn() } },
}));

it('fills in the email again after "Use a different email", so a typo can be fixed', async () => {
  sendCode.mockResolvedValue({ error: null });
  render(<LoginForm heading="Log in" intro="" headingLevel="h1" onSignedIn={vi.fn()} />);
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('Email'), 'ana@exmaple.com');
  await user.click(screen.getByRole('button', { name: 'Email me a code' }));
  await user.click(await screen.findByRole('button', { name: 'Use a different email' }));

  const emailField = screen.getByLabelText('Email');
  expect(emailField).toHaveValue('ana@exmaple.com');
  expect(emailField).toHaveFocus();
});
