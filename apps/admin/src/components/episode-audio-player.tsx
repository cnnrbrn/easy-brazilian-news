import { useEffect, useState } from 'react';

type EpisodeAudioPlayerProps = {
  episodeId: number;
  // The episode's updatedAt, so regenerated audio is fetched again instead of reused.
  version: string;
};

// Downloads the whole MP3 and plays it from memory. Playing straight from the URL would need the
// API to answer range requests to let you skip ahead, which it doesn't.
export function EpisodeAudioPlayer({ episodeId, version }: EpisodeAudioPlayerProps) {
  const [src, setSrc] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | undefined;
    let isCancelled = false;

    fetch(`/api/admin/episodes/${episodeId}/audio?v=${encodeURIComponent(version)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Audio request failed with ${res.status}`);
        return res.blob();
      })
      .then((mp3) => {
        if (isCancelled) return;
        objectUrl = URL.createObjectURL(mp3);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (!isCancelled) setFailed(true);
      });

    // Frees the in-memory copy when the page closes or the audio changes.
    return () => {
      isCancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [episodeId, version]);

  if (failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load the audio.
      </p>
    );
  }

  if (!src) return <p className="text-sm text-muted-foreground">Loading audio...</p>;

  return <audio controls src={src} className="w-full" />;
}
