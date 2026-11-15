// Only paths on this site, so /login?redirect=https://evil.com can't send a learner elsewhere
// straight after a real login.
export function safeRedirect(param: string | null): string {
  if (param === null) return '/';
  if (!param.startsWith('/')) return '/';
  // Browsers read //evil.com and /\evil.com as other sites.
  if (param.startsWith('//') || param.startsWith('/\\')) return '/';
  return param;
}
