import type { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/api-error';
import { sessionQueryOptions } from '@/lib/auth-client';
import type { createAppRouter } from '@/router';

function isUnauthorised(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/**
 * The session can expire while the admin is open. Any query or mutation that then gets a 401
 * sends you to the login page, so no page has to check for it itself.
 */
export function sendToLoginOn401(
  queryClient: QueryClient,
  router: ReturnType<typeof createAppRouter>,
): void {
  function sendToLogin() {
    // Several requests can fail at once; the first one already redirected.
    if (router.state.location.pathname === '/login') return;

    // The cached session still says signed in; without this, the guard would let you straight back.
    queryClient.setQueryData(sessionQueryOptions.queryKey, null);
    void router.navigate({ to: '/login', search: { redirect: router.state.location.href } });
  }

  queryClient.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      if (isUnauthorised(event.action.error)) sendToLogin();
    }
  });

  queryClient.getMutationCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      if (isUnauthorised(event.action.error)) sendToLogin();
    }
  });
}
