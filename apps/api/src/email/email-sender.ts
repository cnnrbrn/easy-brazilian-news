import { Logger } from '@nestjs/common';

import type { Env } from '../config/env';

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** How a sign-in code reaches the user. */
export interface EmailSender {
  sendSignInCode(email: string, code: string): Promise<void>;
}

/** Prints the code instead of emailing it, so local sign-in works without an email account. */
export class LogEmailSender implements EmailSender {
  private readonly logger = new Logger('Email');

  async sendSignInCode(email: string, code: string): Promise<void> {
    this.logger.log(`Sign-in code for ${email}: ${code}`);
  }
}

export function createEmailSender(env: Env): EmailSender {
  // Anyone who could read the logs could sign in as anyone.
  if (env.NODE_ENV === 'production') {
    throw new Error('No email sender for production yet: sign-in codes would only be logged');
  }

  return new LogEmailSender();
}
