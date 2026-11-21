import { queryOptions } from '@tanstack/react-query';
import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// No baseURL: it calls /api/auth on this origin, which Vite proxies to the API, so the cookie is first-party.
export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
  // Better Auth keeps the fetch it found at startup. Looking it up per call lets tests stub it.
  fetchOptions: { customFetchImpl: (input, init) => fetch(input, init) },
});

export type Session = typeof authClient.$Infer.Session;

/** The signed-in session, or null. Cached so each page change doesn't ask the API again. */
export const sessionQueryOptions = queryOptions({
  queryKey: ['session'],
  queryFn: async (): Promise<Session | null> => {
    const { data, error } = await authClient.getSession();
    if (error) throw new Error(error.message ?? 'Could not check the session');
    return data;
  },
});
