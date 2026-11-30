import { Logger } from '@nestjs/common';

import type { Env } from '../config/env';
import { ResendEmailSender } from './resend-email-sender';

export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** A message from the public feedback form. */
export type Feedback = {
  message: string;
  email?: string;
  page?: string;
};

/** How a sign-in code reaches the user, and feedback reaches the site's inbox. */
export interface EmailSender {
  sendSignInCode(email: string, code: string): Promise<void>;
  sendFeedback(to: string, feedback: Feedback): Promise<void>;
}

/** Prints emails instead of sending them, so local sign-in and feedback work without an email account. */
export class LogEmailSender implements EmailSender {
  private readonly logger = new Logger('Email');

  async sendSignInCode(email: string, code: string): Promise<void> {
    this.logger.log(`Sign-in code for ${email}: ${code}`);
  }

  async sendFeedback(to: string, feedback: Feedback): Promise<void> {
    this.logger.log(`Feedback for ${to}: ${JSON.stringify(feedback)}`);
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
