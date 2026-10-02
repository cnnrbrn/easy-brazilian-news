import { queryOptions } from '@tanstack/react-query';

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
  if (!res.ok) throw new Error(`Failed to load episodes (${res.status})`);

  return res.json() as Promise<EpisodeListItem[]>;
}

export const episodesQueryOptions = queryOptions({
  queryKey: ['episodes'],
  queryFn: fetchEpisodes,
});
