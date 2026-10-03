import { queryOptions } from '@tanstack/react-query';

import { toApiError } from './api-error';

// Mirrors listColumns in the API's episodes.service.ts; dates arrive as JSON strings.
export type EpisodeListItem = {
  id: number;
  date: string;
  title: string;
  slug: string;
  status: string;
  renderStatus: string;
  youtubeUrl: string | null;
  hasAudio: boolean;
  createdAt: string;
  updatedAt: string;
};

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

// Mirrors createEpisodeSchema in the API.
export type CreateEpisodeInput = {
  date: string;
  title: string;
  script: string;
};

export async function createEpisode(input: CreateEpisodeInput): Promise<EpisodeListItem> {
  const res = await fetch('/api/admin/episodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeListItem>;
}
