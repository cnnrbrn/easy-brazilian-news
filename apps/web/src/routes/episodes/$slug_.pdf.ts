import { createFileRoute } from '@tanstack/react-router';

import { fetchFromApi } from '../../lib/api';

// The download link for an episode's PDF. On the live domain /api goes to the web app, not the
// API, so this passes the API's PDF on. ?theme=dark for the dark version.
export const Route = createFileRoute('/episodes/$slug_/pdf')({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const theme = new URL(request.url).searchParams.get('theme') === 'dark' ? 'dark' : 'light';
        const apiResponse = await fetchFromApi(
          `/api/episodes/${encodeURIComponent(params.slug)}/pdf?theme=${theme}`,
        );
        if (!apiResponse.ok) {
          return new Response('The PDF is not available', { status: apiResponse.status });
        }

        return new Response(apiResponse.body, {
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': apiResponse.headers.get('Content-Disposition') ?? 'attachment',
          },
        });
      },
    },
  },
});
