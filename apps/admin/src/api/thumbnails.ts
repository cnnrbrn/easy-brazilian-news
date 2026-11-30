import type { GeneratedThumbnails, GenerateThumbnailsInput } from '@ebn/contracts';

import { toApiError } from './api-error';

// Takes about 30 seconds. Nothing is saved until one is picked.
export async function generateThumbnails(
  episodeId: number,
  input: GenerateThumbnailsInput,
): Promise<GeneratedThumbnails> {
  const res = await fetch(`/api/admin/episodes/${episodeId}/thumbnails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<GeneratedThumbnails>;
}

// Sent as raw PNG bytes, not JSON: the API only takes images that big as image/png.
export async function saveThumbnail(episodeId: number, base64Png: string): Promise<void> {
  // Fetching a data URL turns the base64 back into bytes without a decoding loop.
  const png = await (await fetch(`data:image/png;base64,${base64Png}`)).blob();

  const res = await fetch(`/api/admin/episodes/${episodeId}/thumbnail`, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: png,
  });

  if (!res.ok) throw await toApiError(res);
}
