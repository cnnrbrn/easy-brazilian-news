import type { DraftedScript, DraftScriptInput } from '@ebn/contracts';

import { toApiError } from './api-error';

// Takes a minute or two: it reads the feeds, then picks, writes and checks. Saves nothing.
export async function draftScript(input: DraftScriptInput): Promise<DraftedScript> {
  const res = await fetch('/api/admin/scripts/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<DraftedScript>;
}
