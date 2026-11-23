// '2026-09-15' parses as midnight UTC. Without UTC here, a browser in Brazil would show the 14th.
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function formatDate(date: string) {
  return dateFormat.format(new Date(date));
}

export function formatMinutes(seconds: number) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}
