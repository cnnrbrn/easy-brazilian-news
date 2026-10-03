import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import type { UpdateEpisodeInput } from '@ebn/contracts';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

import { ApiError } from '@/api/api-error';
import {
  deleteEpisode,
  episodeQueryOptions,
  episodesQueryOptions,
  updateEpisode,
} from '@/api/episodes';
import { ConfirmDialog } from '@/components/confirm-dialog';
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
        <Link to="/episodes">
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
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const saveMutation = useMutation({
    mutationFn: (input: UpdateEpisodeInput) => updateEpisode(id, input),
    onSuccess: async () => {
      // ['episodes'] prefixes ['episodes', id], so this refetches the list and this episode.
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        refetchType: 'all',
      });
      await navigate({ to: '/episodes' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteEpisode(id),
    onSuccess: async () => {
      // exact: refetching ['episodes', id] too would 404 now it's gone.
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        exact: true,
        refetchType: 'all',
      });
      await navigate({ to: '/episodes' });
      queryClient.removeQueries({ queryKey: episodeQueryOptions(id).queryKey });
    },
  });

  return (
    <>
      <Header />
      <EpisodeForm
        defaultValues={{ date: episode.date, title: episode.title, script: episode.script }}
        scriptLocked={episode.hasAudio}
        onSubmit={(input) => saveMutation.mutate(input)}
        error={saveMutation.error}
        isPending={saveMutation.isPending}
        submitLabel="Save changes"
        pendingLabel="Saving..."
      />

      <div className="mt-8 border-t pt-6">
        <ConfirmDialog
          trigger={
            <Button variant="destructive" disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? 'Deleting...' : 'Delete episode'}
            </Button>
          }
          title="Delete this episode?"
          description="This can't be undone."
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteMutation.mutate()}
        />
        {deleteMutation.isError && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            Could not delete the episode.
          </p>
        )}
      </div>
    </>
  );
}
