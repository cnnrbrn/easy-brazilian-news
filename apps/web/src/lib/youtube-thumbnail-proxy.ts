// YouTube video IDs are 11 letters, digits, "-" or "_". Anything else never reaches YouTube.
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// The same 1280x720 image in both. WebP is about a third of the bytes; JPEG stays for link
// previews, since some don't show WebP.
const sources = {
  jpg: { url: 'https://i.ytimg.com/vi', file: 'maxresdefault.jpg', contentType: 'image/jpeg' },
  webp: {
    url: 'https://i.ytimg.com/vi_webp',
    file: 'maxresdefault.webp',
    contentType: 'image/webp',
  },
} as const;

export type ThumbnailFormat = keyof typeof sources;

const notFound = () => new Response('Not found', { status: 404 });

// Passes YouTube's thumbnail on from our domain, so visitors never load anything from YouTube
// before pressing Play (ADR 0008).
export async function proxyYoutubeThumbnail(
  videoId: string,
  format: ThumbnailFormat,
): Promise<Response> {
  if (!VIDEO_ID.test(videoId)) return notFound();

  const source = sources[format];
  const youtubeResponse = await fetch(`${source.url}/${videoId}/${source.file}`);
  // With no 1280x720 version, YouTube sends a 404 with a grey placeholder. A plain 404
  // instead lets the page fall back to its own cover.
  if (!youtubeResponse.ok) return notFound();

  return new Response(youtubeResponse.body, {
    headers: {
      'Content-Type': source.contentType,
      // A day: long enough to save requests, short enough to pick up a replaced thumbnail.
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
