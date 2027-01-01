// Resend's reply ends up in the error message, and it can repeat the address it refused.
export function withoutEmails(message: string): string {
  return message.replace(/[\w.%+-]+@[\w-]+(\.[\w-]+)+/g, '[email]');
}
