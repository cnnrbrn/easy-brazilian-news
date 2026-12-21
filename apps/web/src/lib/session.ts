import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestIP, setResponseHeader } from '@tanstack/react-start/server';

import { fetchFromApi } from './api';

export type SignedInUser = { email: string };

type GetSessionResponse = { user: { email: string } } | null;

// On the server, so the first HTML already has the right header: no "Log in" flash.
export const fetchSignedInUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SignedInUser | null> => {
    const cookie = getRequestHeader('cookie');
    if (!cookie) return null;

    // Passed on so Better Auth's rate limit counts each visitor, not this server.
    const headers: Record<string, string> = { cookie };
    const visitorIp = getRequestIP({ xForwardedFor: true });
    if (visitorIp) headers['X-Forwarded-For'] = visitorIp;

    // The API being down shouldn't break every page: the reader just looks signed out.
    let res: Response;
    try {
      res = await fetchFromApi('/api/auth/get-session', { headers });
    } catch (error) {
      console.error('Session request failed', error);
      return null;
    }
    if (!res.ok) {
      console.error(`Session request failed with ${res.status}`);
      return null;
    }

    // Once a day Better Auth extends the session and sends a new cookie. Passed on, or the
    // browser's cookie still runs out 7 days after signing in.
    const newCookies = res.headers.getSetCookie();
    if (newCookies.length > 0) setResponseHeader('set-cookie', newCookies);

    const body: GetSessionResponse = await res.json();
    if (body === null) return null;
    return { email: body.user.email };
  },
);
