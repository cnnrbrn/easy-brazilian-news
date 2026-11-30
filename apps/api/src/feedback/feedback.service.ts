import { Inject, Injectable } from '@nestjs/common';
import type { SendFeedbackInput } from '@ebn/contracts';

import { EMAIL_SENDER, type EmailSender } from '../email/email-sender';

// The address on the Privacy and Terms pages.
export const FEEDBACK_INBOX = 'hello@easybraziliannews.com';

@Injectable()
export class FeedbackService {
  constructor(@Inject(EMAIL_SENDER) private readonly emailSender: EmailSender) {}

  async send(input: SendFeedbackInput): Promise<void> {
    // A filled honeypot means a bot. It gets the same reply as a person, so it can't tell.
    if (input.website) return;

    await this.emailSender.sendFeedback(FEEDBACK_INBOX, {
      message: input.message,
      email: input.email,
      page: input.page,
    });
  }
}
