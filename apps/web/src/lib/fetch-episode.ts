import type { PublicEpisodeDetail } from '@ebn/contracts';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { fetchFromApi } from './api';

// Shared by the episode page and its print page.
export const fetchEpisode = createServerFn({ method: 'GET' })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const res = await fetchFromApi(`/api/episodes/${encodeURIComponent(slug)}`);
    // A draft 404s too, so it shows the same page as a slug that never existed.
    if (res.status === 404) throw notFound();
    if (!res.ok) throw new Error(`Episode request failed with ${res.status}`);

    const episode: PublicEpisodeDetail = await res.json();
    return episode;
  });
