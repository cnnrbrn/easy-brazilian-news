import { getRequestHeader, getRequestIP } from '@tanstack/react-start/server';

import { fetchFromApi } from './api';

// Only call this from server functions, like fetchFromApi.
export function postAsReader(path: string, body: unknown) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  // Both are for the daily limits: the API counts a signed-in reader by account, others by IP.
  const cookie = getRequestHeader('cookie');
  if (cookie) headers.cookie = cookie;
  const visitorIp = getRequestIP({ xForwardedFor: true });
  if (visitorIp) headers['X-Forwarded-For'] = visitorIp;

  return fetchFromApi(path, { method: 'POST', headers, body: JSON.stringify(body) });
}
