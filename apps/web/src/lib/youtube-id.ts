// Our own route for the video's YouTube thumbnail (ADR 0008), so visitors never load from YouTube.
export function youtubeThumbnailPath(videoId: string): string {
  return `/youtube-thumbnail/${videoId}.jpg`;
}

// The admin stores whatever link was pasted: watch?v=, youtu.be/ or /embed/.
export function youtubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.hostname === 'youtu.be') return parsed.pathname.slice(1) || null;

  const fromQuery = parsed.searchParams.get('v');
  if (fromQuery) return fromQuery;

  const embedMatch = parsed.pathname.match(/^\/(embed|shorts|live)\/([^/]+)/);
  return embedMatch?.[2] ?? null;
}
