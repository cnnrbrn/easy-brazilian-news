import { queryOptions } from '@tanstack/react-query';

import { toApiError } from './api-error';

export async function fetchIsAdmin(): Promise<boolean> {
  const res = await fetch('/api/admin/me');

  if (res.status === 403) return false;
  if (!res.ok) throw await toApiError(res);

  return true;
}

// Keyed by user, so signing in as someone else asks again instead of reusing the last answer.
export function isAdminQueryOptions(userId: string) {
  return queryOptions({
    queryKey: ['is-admin', userId],
    queryFn: fetchIsAdmin,
  });
}
