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

// Mirrors the API's Word type in db/schema.ts.
export type Word = {
  text: string;
  start: number;
  end: number;
  lineBreak?: true;
};

// Mirrors detailColumns in the API's episodes.service.ts.
export type EpisodeDetail = EpisodeListItem & {
  script: string;
  summary: string | null;
  metaDescription: string | null;
  audioDurationSecs: number | null;
  words: Word[] | null;
  renderedAt: string | null;
};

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

export type UpdateEpisodeInput = Partial<CreateEpisodeInput>;

export async function updateEpisode(id: number, input: UpdateEpisodeInput): Promise<EpisodeDetail> {
  const res = await fetch(`/api/admin/episodes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!res.ok) throw await toApiError(res);

  return res.json() as Promise<EpisodeDetail>;
}
