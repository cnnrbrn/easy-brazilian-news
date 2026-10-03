import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

import { ApiError } from '@/api/api-error';
import { episodeQueryOptions } from '@/api/episodes';
import { EpisodeForm } from '@/components/episode-form';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/episodes/$id')({
  // URL params are strings; convert once so the loader and component get a number.
  params: {
    parse: ({ id }) => ({ id: Number(id) }),
    stringify: ({ id }) => ({ id: String(id) }),
  },
  loader: ({ context, params }) =>
    context.queryClient.query({ ...episodeQueryOptions(params.id), staleTime: 'static' }),
  component: EditEpisodePage,
  pendingComponent: () => <PageMessage>Loading...</PageMessage>,
  errorComponent: ({ error }) => (
    <PageMessage>
      {error instanceof ApiError && error.status === 404
        ? 'Episode not found.'
        : 'Could not load episode.'}
    </PageMessage>
  ),
});

function Header() {
  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2.5">
        <Link to="/">
          <ArrowLeft data-icon="inline-start" />
          Back to episodes
        </Link>
      </Button>
      <h1 className="text-2xl font-semibold">Edit episode</h1>
    </>
  );
}

function PageMessage({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <p className="mt-4">{children}</p>
    </>
  );
}

function EditEpisodePage() {
  const { id } = Route.useParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(id));

  return (
    <>
      <Header />
      <EpisodeForm
        defaultValues={{ date: episode.date, title: episode.title, script: episode.script }}
        scriptLocked={episode.hasAudio}
        // Saving is the next step.
        onSubmit={() => {}}
        error={null}
        isPending={false}
        submitLabel="Save changes"
        pendingLabel="Saving..."
      />
    </>
  );
}
