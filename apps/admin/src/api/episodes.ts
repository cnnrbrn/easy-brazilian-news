import type {
  CreateEpisodeInput,
  EpisodeDetail,
  EpisodeListItem,
  LineBreaksInput,
  UpdateEpisodeInput,
} from '@ebn/contracts';
import { queryOptions } from '@tanstack/react-query';

import { toApiError } from './api-error';

export async function fetchEpisodes(): Promise<EpisodeListItem[]> {
  const res = await fetch('/api/admin/episodes');

  // fetch only rejects on network failure, not on 4xx/5xx.
  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeListItem[]>;
}

export const episodesQueryOptions = queryOptions({
  queryKey: ['episodes'],
  queryFn: fetchEpisodes,
});

export async function createEpisode(input: CreateEpisodeInput): Promise<EpisodeDetail> {
  const res = await fetch('/api/admin/episodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}

export async function fetchEpisode(id: number): Promise<EpisodeDetail> {
  const res = await fetch(`/api/admin/episodes/${id}`);

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}

// Nested under ['episodes'], so invalidating the list invalidates every episode too.
export const episodeQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ['episodes', id],
    queryFn: () => fetchEpisode(id),
  });

export async function updateEpisode(id: number, input: UpdateEpisodeInput): Promise<EpisodeDetail> {
  const res = await fetch(`/api/admin/episodes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}

// replace: true reads the script again over existing audio, which clears the line breaks.
export async function generateAudio(id: number, replace = false): Promise<EpisodeDetail> {
  const query = replace ? '?replace=true' : '';
  const res = await fetch(`/api/admin/episodes/${id}/audio${query}`, { method: 'POST' });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}

export async function saveLineBreaks(id: number, input: LineBreaksInput): Promise<EpisodeDetail> {
  const res = await fetch(`/api/admin/episodes/${id}/line-breaks`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}

export async function deleteEpisode(id: number): Promise<void> {
  const res = await fetch(`/api/admin/episodes/${id}`, { method: 'DELETE' });

  // A 204 has no body, so there's nothing to parse.
  if (!res.ok) throw await toApiError(res);
}
