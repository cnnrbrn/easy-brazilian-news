import { createFileRoute } from '@tanstack/react-router';

import { proxyYoutubeThumbnail } from '../../../lib/youtube-thumbnail-proxy';

// The 640px WebP, about half the bytes, for screens that don't need the full cover.
export const Route = createFileRoute('/youtube-thumbnail/small/{$videoId}.webp')({
  server: {
    handlers: {
      GET: ({ params }) => proxyYoutubeThumbnail(params.videoId, 'webp', 'small'),
    },
  },
});
