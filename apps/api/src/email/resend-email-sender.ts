import type { EmailSender } from './email-sender';

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async sendSignInCode(email: string, code: string): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: email,
        subject: 'Your sign-in code',
        text: `Your sign-in code for Easy Brazilian News is ${code}.\n\nIf you did not ask for it, ignore this email.`,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`Resend returned ${res.status}: ${await res.text()}`);
    }
  }
}
