// What goes before the colon in a YouTube title, picked in the admin. Short, because search
// results cut titles off at about 70 characters and the story titles need the rest.
export const youtubeTitlePrefixes = [
  'Slow Brazilian Portuguese News',
  'Slow Portuguese News',
  'Portuguese Listening Practice',
  'Easy Brazilian Portuguese News',
  'Slow Brazilian Listening Practice',
] as const;

export type YoutubeTitlePrefix = (typeof youtubeTitlePrefixes)[number];

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com'];

// Every YouTube video ID is 11 letters, digits, "-" or "_".
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * The video ID from whatever link was pasted: watch?v=, youtu.be/, /embed/, /shorts/ or /live/.
 * Null for anything that isn't a link to one YouTube video. Shared, so the API refuses a link
 * the site couldn't play.
 */
export function youtubeId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  let id: string | null = null;
  if (parsed.hostname === 'youtu.be') {
    id = parsed.pathname.slice(1);
  } else if (YOUTUBE_HOSTS.includes(parsed.hostname)) {
    const pathMatch = parsed.pathname.match(/^\/(embed|shorts|live)\/([^/]+)/);
    id = parsed.searchParams.get('v') ?? pathMatch?.[2] ?? null;
  }

  return id && VIDEO_ID.test(id) ? id : null;
}
