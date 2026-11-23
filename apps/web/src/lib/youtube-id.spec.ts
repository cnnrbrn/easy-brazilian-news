import { describe, expect, it } from 'vitest';

import { youtubeId } from './youtube-id';

describe('youtubeId', () => {
  it('reads the id from each kind of YouTube link', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=abc123&t=10s')).toBe('abc123');
    expect(youtubeId('https://youtu.be/abc123?si=x')).toBe('abc123');
    expect(youtubeId('https://www.youtube.com/embed/abc123')).toBe('abc123');
    expect(youtubeId('https://www.youtube.com/shorts/abc123')).toBe('abc123');
  });

  it('returns null for a link with no video id', () => {
    expect(youtubeId('https://www.youtube.com/@easybraziliannews')).toBeNull();
    expect(youtubeId('not a url')).toBeNull();
  });
});
