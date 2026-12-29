import type { ExplainWordInput, ExplainWordResponse } from '@ebn/contracts';
import { createServerFn } from '@tanstack/react-start';

import { postAsReader } from './post-as-reader';

export type ExplainWordResult = { status: 'loaded'; text: string } | { status: 'limitReached' };

// What a transcript word means where it's used, for the panel.
export const explainWord = createServerFn({ method: 'POST' })
  .validator((input: ExplainWordInput & { slug: string }) => input)
  .handler(async ({ data: { slug, transcriptPosition } }): Promise<ExplainWordResult> => {
    const res = await postAsReader(`/api/episodes/${encodeURIComponent(slug)}/explanations`, {
      transcriptPosition,
    });
    if (res.status === 429) return { status: 'limitReached' };
    if (!res.ok) throw new Error(`Explanation request failed with ${res.status}`);

    const body: ExplainWordResponse = await res.json();
    return { status: 'loaded', text: body.explanation };
  });
