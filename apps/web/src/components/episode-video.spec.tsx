import type { PublicEpisode } from '@ebn/contracts';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EpisodeVideo } from './episode-video';

const episode: PublicEpisode = {
  date: '2026-11-18',
  title: 'Eleições em São Paulo',
  slug: 'eleicoes',
  summary: null,
  youtubeUrl: 'https://www.youtube.com/watch?v=QltdFvHRTew',
  audioDurationSecs: 372,
  coverColour: 'coral',
  storyTitles: ['Eleições em São Paulo'],
};

afterEach(() => {
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
});

describe('EpisodeVideo', () => {
  it('loads YouTube only after Play is pressed', async () => {
    // A plain function, not an arrow, because the component calls it with `new`.
    const Player = vi.fn(function () {
      return { playVideo() {}, seekTo() {}, getCurrentTime: () => 0, destroy() {} };
    });
    const user = userEvent.setup();
    render(<EpisodeVideo episode={episode} />);

    expect(document.querySelector('script[src*="youtube.com"]')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Play · 6 min' }));
    expect(document.querySelector('script[src*="youtube.com"]')).not.toBeNull();

    // What the real script does once it has loaded.
    window.YT = { Player, PlayerState: { PLAYING: 1 } };
    window.onYouTubeIframeAPIReady?.();

    await vi.waitFor(() =>
      expect(Player).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          videoId: 'QltdFvHRTew',
          host: 'https://www.youtube-nocookie.com',
        }),
      ),
    );
  });
});
