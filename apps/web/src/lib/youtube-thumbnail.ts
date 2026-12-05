import type { ThumbnailFormat, ThumbnailSize } from './youtube-thumbnail-proxy';

// Our own route for the video's YouTube thumbnail (ADR 0008), so visitors never load from YouTube.
export function youtubeThumbnailPath(
  videoId: string,
  format: ThumbnailFormat,
  size: ThumbnailSize = 'large',
): string {
  const folder = size === 'small' ? 'small/' : '';
  return `/youtube-thumbnail/${folder}${videoId}.${format}`;
}
