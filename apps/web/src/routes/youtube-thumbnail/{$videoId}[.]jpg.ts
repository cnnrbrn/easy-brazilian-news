import { createFileRoute } from '@tanstack/react-router';

import { proxyYoutubeThumbnail } from '../../lib/youtube-thumbnail-proxy';

// JPEG for link previews (og:image). The covers on the page use the WebP route.
export const Route = createFileRoute('/youtube-thumbnail/{$videoId}.jpg')({
  server: {
    handlers: {
      GET: ({ params }) => proxyYoutubeThumbnail(params.videoId, 'jpg'),
    },
  },
});
