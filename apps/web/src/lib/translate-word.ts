import type { TranslateWordInput, TranslateWordResponse } from '@ebn/contracts';
import { createServerFn } from '@tanstack/react-start';

import { postAsReader } from './post-as-reader';

export type TranslateWordResult = { status: 'loaded'; text: string } | { status: 'limitReached' };

// The gloss: the short English translation shown above a transcript word.
export const translateWord = createServerFn({ method: 'POST' })
  .validator((input: TranslateWordInput & { slug: string }) => input)
  .handler(async ({ data: { slug, transcriptPosition } }): Promise<TranslateWordResult> => {
    const res = await postAsReader(`/api/episodes/${encodeURIComponent(slug)}/translations`, {
      transcriptPosition,
    });
    if (res.status === 429) return { status: 'limitReached' };
    if (!res.ok) throw new Error(`Translation request failed with ${res.status}`);

    const body: TranslateWordResponse = await res.json();
    return { status: 'loaded', text: body.translation };
  });
