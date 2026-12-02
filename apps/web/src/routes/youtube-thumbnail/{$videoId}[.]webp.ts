import { createFileRoute } from '@tanstack/react-router';

import { proxyYoutubeThumbnail } from '../../lib/youtube-thumbnail-proxy';

// WebP for the covers on the page: the same image as the JPEG at about a third of the bytes.
export const Route = createFileRoute('/youtube-thumbnail/{$videoId}.webp')({
  server: {
    handlers: {
      GET: ({ params }) => proxyYoutubeThumbnail(params.videoId, 'webp'),
    },
  },
});
