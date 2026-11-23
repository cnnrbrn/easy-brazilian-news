// Only the parts of YouTube's IFrame Player API this site uses.
export type YouTubePlayer = {
  playVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  destroy(): void;
};

type PlayerOptions = {
  host: string;
  videoId: string;
  playerVars: Record<string, number>;
  events: {
    onReady: (event: { target: YouTubePlayer }) => void;
    onStateChange: (event: { data: number; target: YouTubePlayer }) => void;
  };
};

export type YouTubeApi = {
  Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer;
  PlayerState: { PLAYING: number };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoading: Promise<YouTubeApi> | null = null;

// Adds YouTube's script the first time it's needed, and only once.
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (apiLoading) return apiLoading;

  apiLoading = new Promise((resolve) => {
    // The script calls this global when it's ready.
    window.onYouTubeIframeAPIReady = () => {
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.append(script);
  });

  return apiLoading;
}
