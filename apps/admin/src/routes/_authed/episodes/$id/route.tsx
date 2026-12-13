import { createFileRoute } from '@tanstack/react-router';

import { ApiError } from '@/api/api-error';
import { episodeQueryOptions } from '@/api/episodes';

// Parent of the edit and line breaks pages, so both get the episode title crumb.
// No component: the router renders an <Outlet /> for the child page.
export const Route = createFileRoute('/_authed/episodes/$id')({
  // URL params are strings; convert once so every child gets a number.
  params: {
    parse: ({ id }) => ({ id: Number(id) }),
    stringify: ({ id }) => ({ id: String(id) }),
  },
  // Fills the query cache for the child pages; returns only the breadcrumb.
  loader: async ({ context, params }) => {
    const episode = await context.queryClient.query({
      ...episodeQueryOptions(params.id),
      staleTime: 'static',
    });
    return { crumb: episode.title || 'Untitled' };
  },
  pendingComponent: () => <p className="mt-4">Loading...</p>,
  errorComponent: ({ error }) => (
    <p className="mt-4">
      {error instanceof ApiError && error.status === 404
        ? 'Episode not found.'
        : 'Could not load episode.'}
    </p>
  ),
});
