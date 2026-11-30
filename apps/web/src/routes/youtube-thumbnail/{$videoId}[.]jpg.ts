import { createFileRoute } from '@tanstack/react-router';

// YouTube video IDs are 11 letters, digits, "-" or "_". Anything else never reaches YouTube.
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const notFound = () => new Response('Not found', { status: 404 });

// Passes YouTube's thumbnail on from our domain, so visitors never load anything from YouTube
// before pressing Play (ADR 0008).
export const Route = createFileRoute('/youtube-thumbnail/{$videoId}.jpg')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!VIDEO_ID.test(params.videoId)) return notFound();

        const res = await fetch(`https://i.ytimg.com/vi/${params.videoId}/maxresdefault.jpg`);
        // With no 1280x720 version, YouTube sends a 404 with a grey placeholder. A plain 404
        // instead lets the page fall back to its own cover.
        if (!res.ok) return notFound();

        return new Response(res.body, {
          headers: {
            'Content-Type': 'image/jpeg',
            // A day: long enough to save requests, short enough to pick up a replaced thumbnail.
            'Cache-Control': 'public, max-age=86400',
          },
        });
      },
    },
  },
});
