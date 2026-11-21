/**
 * Where to go after signing in. Only paths on this site: `?redirect=https://evil.example`
 * or `//evil.example` would otherwise send a fresh session to someone else's page.
 */
export function safeRedirect(redirect: string | undefined): string {
  const isLocalPath =
    redirect !== undefined && redirect.startsWith('/') && !redirect.startsWith('//');

  return isLocalPath ? redirect : '/episodes';
}
