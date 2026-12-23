import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';

import { isAdminQueryOptions } from '@/api/admin-check';
import { sessionQueryOptions, type Session } from '@/lib/auth-client';
import { sendToLoginOn401 } from '@/lib/send-to-login-on-401';

import { createAppRouter } from '../router';

const adminSession: Session = {
  user: {
    id: 'user-1',
    name: '',
    email: 'admin@example.com',
    emailVerified: true,
    image: null,
    createdAt: new Date('2026-11-21T09:00:00Z'),
    updatedAt: new Date('2026-11-21T09:00:00Z'),
  },
  session: {
    id: 'session-1',
    userId: 'user-1',
    token: 'test-token',
    expiresAt: new Date('2026-11-28T09:00:00Z'),
    createdAt: new Date('2026-11-21T09:00:00Z'),
    updatedAt: new Date('2026-11-21T09:00:00Z'),
    ipAddress: null,
    userAgent: null,
  },
};

// Renders the whole app at `path`, as a user arriving at that URL would see it.
// Signed in as the admin by default, by seeding the cached session and admin check,
// so page tests needn't stub the auth API.
export function renderRoute(path: string, { signedIn = true }: { signedIn?: boolean } = {}) {
  // A fresh client per test so no cached data leaks between them; no retries
  // so an error shows at once.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(sessionQueryOptions.queryKey, signedIn ? adminSession : null);
  if (signedIn) {
    queryClient.setQueryData(isAdminQueryOptions(adminSession.user.id).queryKey, true);
  }
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createAppRouter(queryClient, history);
  // Same as main.tsx, so tests run what the app runs.
  sendToLoginOn401(queryClient, router);

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { history };
}
