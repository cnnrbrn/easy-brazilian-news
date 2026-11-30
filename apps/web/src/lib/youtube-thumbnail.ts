// Our own route for the video's YouTube thumbnail (ADR 0008), so visitors never load from YouTube.
export function youtubeThumbnailPath(videoId: string): string {
  return `/youtube-thumbnail/${videoId}.jpg`;
}
