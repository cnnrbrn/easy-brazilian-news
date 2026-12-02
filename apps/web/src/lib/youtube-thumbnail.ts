import type { ThumbnailFormat } from './youtube-thumbnail-proxy';

// Our own route for the video's YouTube thumbnail (ADR 0008), so visitors never load from YouTube.
export function youtubeThumbnailPath(videoId: string, format: ThumbnailFormat): string {
  return `/youtube-thumbnail/${videoId}.${format}`;
}
