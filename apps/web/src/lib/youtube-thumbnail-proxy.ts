// YouTube video IDs are 11 letters, digits, "-" or "_". Anything else never reaches YouTube.
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// The same image in both. WebP is about a third of the bytes; JPEG stays for link previews,
// since some don't show WebP.
const sources = {
  jpg: { url: 'https://i.ytimg.com/vi', contentType: 'image/jpeg' },
  webp: { url: 'https://i.ytimg.com/vi_webp', contentType: 'image/webp' },
} as const;

// Large is 1280x720. Small is 640x480, with black bars that the 16:9 cover crops off.
const fileNames = { large: 'maxresdefault', small: 'sddefault' } as const;

export type ThumbnailFormat = keyof typeof sources;
export type ThumbnailSize = keyof typeof fileNames;

const notFound = () => new Response('Not found', { status: 404 });

// Passes YouTube's thumbnail on from our domain, so visitors never load anything from YouTube
// before pressing Play (ADR 0008).
export async function proxyYoutubeThumbnail(
  videoId: string,
  format: ThumbnailFormat,
  size: ThumbnailSize = 'large',
): Promise<Response> {
  if (!VIDEO_ID.test(videoId)) return notFound();

  const source = sources[format];
  const youtubeResponse = await fetch(`${source.url}/${videoId}/${fileNames[size]}.${format}`);
  // With no version at that size, YouTube sends a 404 with a grey placeholder. A plain 404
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
