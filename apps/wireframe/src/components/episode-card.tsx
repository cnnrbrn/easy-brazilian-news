import type { Episode } from '../data/episodes';
import { formatDate } from '../lib/format';
import { Link } from '../router';

export function EpisodeCard({ episode }: { episode: Episode }) {
  return (
    <Link to={`/episodes/${episode.slug}`} className="flex flex-col gap-3">
      <div className="aspect-video w-full rounded-lg bg-box" />
      <p className="text-sm/4.5 text-muted">{formatDate(episode.date)}</p>
      <p className="text-lg/5.5 font-semibold">{episode.title}</p>
    </Link>
  );
}
