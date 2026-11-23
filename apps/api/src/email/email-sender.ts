import { Logger } from '@nestjs/common';

import type { Env } from '../config/env';
import { ResendEmailSender } from './resend-email-sender';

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
  if (env.NODE_ENV !== 'production') {
    return new LogEmailSender();
  }

  // Never fall back to logging in production: anyone who could read the logs could sign in as anyone.
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    throw new Error('RESEND_API_KEY and EMAIL_FROM are required in production');
  }

  return new ResendEmailSender(env.RESEND_API_KEY, env.EMAIL_FROM);
}
