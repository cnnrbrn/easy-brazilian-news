import type { EmailSender, Feedback } from './email-sender';

type ResendEmail = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async sendSignInCode(email: string, code: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'Your sign-in code',
      text: `Your sign-in code for Easy Brazilian News is ${code}.\n\nIf you did not ask for it, ignore this email.`,
    });
  }

  async sendFeedback(to: string, feedback: Feedback): Promise<void> {
    const lines = [
      feedback.message,
      '',
      `Page: ${feedback.page || 'not given'}`,
      `Email: ${feedback.email || 'not given'}`,
    ];

    await this.send({
      to,
      subject: 'Feedback from Easy Brazilian News',
      text: lines.join('\n'),
      // So pressing Reply answers the visitor, not the site's own sending address.
      replyTo: feedback.email || undefined,
    });
  }

  private async send(email: ResendEmail): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: email.to,
        subject: email.subject,
        text: email.text,
        reply_to: email.replyTo,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Resend returned ${res.status}: ${await res.text()}`);
    }
  }
}
