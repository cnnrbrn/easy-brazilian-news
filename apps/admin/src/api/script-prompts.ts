import type { ScriptPrompts, ScriptPromptsInput } from '@ebn/contracts';
import { queryOptions } from '@tanstack/react-query';

import { toApiError } from './api-error';

export async function fetchScriptPrompts(): Promise<ScriptPrompts> {
  const res = await fetch('/api/admin/script-prompts');

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<ScriptPrompts>;
}

export const scriptPromptsQueryOptions = queryOptions({
  queryKey: ['script-prompts'],
  queryFn: fetchScriptPrompts,
});

export async function saveScriptPrompts(input: ScriptPromptsInput): Promise<ScriptPrompts> {
  const res = await fetch('/api/admin/script-prompts', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<ScriptPrompts>;
}
