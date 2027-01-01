import { expect, it } from 'vitest';

import { withoutEmails } from './without-emails';

it('removes every email address and keeps the rest of the message', () => {
  const message =
    'Resend returned 422: {"message":"Can\'t send to ana.silva+news@mail.example.com.br or <bo@example.com>."}';

  expect(withoutEmails(message)).toBe(
    'Resend returned 422: {"message":"Can\'t send to [email] or <[email]>."}',
  );
});
