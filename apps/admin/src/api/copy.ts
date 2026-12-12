import type {
  CopyProviders,
  WriteCopyInput,
  WriteYoutubeCopyInput,
  WrittenCopy,
  WrittenYoutubeCopy,
} from '@ebn/contracts';
import { queryOptions } from '@tanstack/react-query';

import { toApiError } from './api-error';

export async function fetchCopyProviders(): Promise<CopyProviders> {
  const res = await fetch('/api/admin/copy-providers');

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<CopyProviders>;
}

// Which LLMs have an API key set on the server. Doesn't change while the admin is open.
export const copyProvidersQueryOptions = queryOptions({
  queryKey: ['copy-providers'],
  queryFn: fetchCopyProviders,
  staleTime: Infinity,
});

export async function writeCopy(episodeId: number, input: WriteCopyInput): Promise<WrittenCopy> {
  const res = await fetch(`/api/admin/episodes/${episodeId}/copy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<WrittenCopy>;
}

export async function writeYoutubeCopy(
  episodeId: number,
  input: WriteYoutubeCopyInput,
): Promise<WrittenYoutubeCopy> {
  const res = await fetch(`/api/admin/episodes/${episodeId}/youtube-copy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<WrittenYoutubeCopy>;
}
