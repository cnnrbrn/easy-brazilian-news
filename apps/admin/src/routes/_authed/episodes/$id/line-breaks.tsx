import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { episodeQueryOptions } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';
import LineBreakEditor from '@/components/line-break-editor';

// The episode is loaded by the parent, $id/route.tsx.
export const Route = createFileRoute('/_authed/episodes/$id/line-breaks')({
  loader: () => ({ crumb: 'Line breaks' }),
  component: LineBreaksPage,
});

function LineBreaksPage() {
  const { id } = Route.useParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(id));

  return (
    // About as wide as the video, not the whole screen.
    <div className="max-w-3xl">
      <PageHeader
        title="Line breaks"
        description="Each row is one screen in the video. Click a word to end the screen after it, or click a screen's last word to join it with the next."
      />
      {episode.words ? (
        // key resets the editor's state when moving to another episode.
        <LineBreakEditor key={id} id={id} words={episode.words} />
      ) : (
        <p className="mt-4">Generate audio first.</p>
      )}
    </div>
  );
}
