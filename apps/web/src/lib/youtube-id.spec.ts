import { youtubeId } from '@ebn/contracts';
import { describe, expect, it } from 'vitest';

describe('youtubeId', () => {
  it('reads the id from each kind of YouTube link', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=QltdFvHRTew&t=10s')).toBe('QltdFvHRTew');
    expect(youtubeId('https://youtu.be/QltdFvHRTew?si=x')).toBe('QltdFvHRTew');
    expect(youtubeId('https://www.youtube.com/embed/QltdFvHRTew')).toBe('QltdFvHRTew');
    expect(youtubeId('https://www.youtube.com/shorts/QltdFvHRTew')).toBe('QltdFvHRTew');
  });

  it('returns null for anything that is not one YouTube video', () => {
    expect(youtubeId('https://www.youtube.com/@easybraziliannews')).toBeNull();
    expect(youtubeId('https://vimeo.com/watch?v=QltdFvHRTew')).toBeNull();
    expect(youtubeId('https://www.youtube.com/watch?v=too-short')).toBeNull();
    expect(youtubeId('not a url')).toBeNull();
  });
});
