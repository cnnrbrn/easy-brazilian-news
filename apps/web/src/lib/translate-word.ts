import type { TranslateWordInput, TranslateWordResponse } from '@ebn/contracts';
import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestIP } from '@tanstack/react-start/server';

import { fetchFromApi } from './api';

export type TranslateWordResult = { status: 'loaded'; text: string } | { status: 'limitReached' };

// The gloss: the short English translation shown above a transcript word.
export const translateWord = createServerFn({ method: 'POST' })
  .validator((input: TranslateWordInput & { slug: string }) => input)
  .handler(async ({ data: { slug, transcriptPosition } }): Promise<TranslateWordResult> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    // Both are for the daily limit: the API counts a signed-in reader by account, others by IP.
    const cookie = getRequestHeader('cookie');
    if (cookie) headers.cookie = cookie;
    const visitorIp = getRequestIP({ xForwardedFor: true });
    if (visitorIp) headers['X-Forwarded-For'] = visitorIp;

    const res = await fetchFromApi(`/api/episodes/${encodeURIComponent(slug)}/translations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ transcriptPosition }),
    });
    if (res.status === 429) return { status: 'limitReached' };
    if (!res.ok) throw new Error(`Translation request failed with ${res.status}`);

    const body: TranslateWordResponse = await res.json();
    return { status: 'loaded', text: body.translation };
  });
