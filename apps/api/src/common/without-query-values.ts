// Drizzle ends a failed query's message with its values, which can be an email or IP address.
export function withoutQueryValues(message: string): string {
  return message.replace(/\nparams: .*/s, '');
}
