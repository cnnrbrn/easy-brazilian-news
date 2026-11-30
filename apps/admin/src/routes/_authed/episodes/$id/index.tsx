import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import type { UpdateEpisodeInput } from '@ebn/contracts';

import {
  deleteEpisode,
  episodeQueryOptions,
  episodesQueryOptions,
  generateAudio,
  updateEpisode,
} from '@/api/episodes';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EpisodeAudioPlayer } from '@/components/episode-audio-player';
import { EpisodeForm } from '@/components/episode-form';
import { PageHeader } from '@/components/page-header';
import { PublishCard } from '@/components/publish-card';
import { ThumbnailCard } from '@/components/thumbnail-card';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

// The episode is loaded by the parent, $id/route.tsx.
export const Route = createFileRoute('/_authed/episodes/$id/')({
  component: EditEpisodePage,
});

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

  const generateMutation = useMutation({
    mutationFn: () => generateAudio(id),
    onSuccess: async (updated) => {
      // The response is the updated episode, so no refetch is needed to lock the script.
      queryClient.setQueryData(episodeQueryOptions(id).queryKey, updated);
      // exact: a prefix match would also refetch the episode just written above.
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        exact: true,
        refetchType: 'all',
      });
    },
  });

  // Stays on the page, unlike Save changes, so the new status shows straight away.
  const publishMutation = useMutation({
    mutationFn: (input: UpdateEpisodeInput) => updateEpisode(id, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(episodeQueryOptions(id).queryKey, updated);
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        exact: true,
        refetchType: 'all',
      });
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
      <PageHeader
        title="Edit episode"
        description="The script locks once audio has been generated."
      />
      <EpisodeForm
        episodeId={id}
        defaultValues={{
          date: episode.date,
          title: episode.title,
          script: episode.script,
          summary: episode.summary ?? '',
          metaDescription: episode.metaDescription ?? '',
        }}
        scriptLocked={episode.hasAudio}
        onSubmit={(input) => saveMutation.mutate(input)}
        error={saveMutation.error}
        isPending={saveMutation.isPending}
        submitLabel="Save changes"
        pendingLabel="Saving..."
      />

      <Card className="mt-6 [--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>Audio</CardTitle>
          <CardDescription>
            {episode.hasAudio
              ? 'Audio generated.'
              : 'Generate the voiceover. This locks the script.'}
          </CardDescription>
          <CardAction>
            {episode.hasAudio ? (
              <Button asChild>
                <Link to="/episodes/$id/line-breaks" params={{ id }}>
                  Edit line breaks
                </Link>
              </Button>
            ) : (
              <Button
                disabled={generateMutation.isPending}
                onClick={() => generateMutation.mutate()}
              >
                {generateMutation.isPending ? 'Generating...' : 'Generate audio'}
              </Button>
            )}
          </CardAction>
        </CardHeader>
        {episode.hasAudio && (
          <CardContent>
            <EpisodeAudioPlayer episodeId={id} version={episode.updatedAt} />
          </CardContent>
        )}
        {generateMutation.isError && (
          <CardContent>
            <p role="alert" className="text-sm text-destructive">
              {generateMutation.error.message}
            </p>
          </CardContent>
        )}
      </Card>

      <ThumbnailCard
        episodeId={id}
        hasThumbnail={episode.hasThumbnail}
        savedVersion={episode.updatedAt}
        // Refetches the episode: hasThumbnail turns true and updatedAt changes, which reloads the image.
        onSaved={() =>
          queryClient.invalidateQueries({ queryKey: episodeQueryOptions(id).queryKey })
        }
      />

      <PublishCard
        episode={episode}
        onSave={(input) => publishMutation.mutate(input)}
        error={publishMutation.error}
        isPending={publishMutation.isPending}
      />

      <Card className="mt-6 ring-destructive/30 [--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>Deleting an episode removes it for good.</CardDescription>
          <CardAction>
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
          </CardAction>
        </CardHeader>
        {deleteMutation.isError && (
          <CardContent>
            <p role="alert" className="text-sm text-destructive">
              Could not delete the episode.
            </p>
          </CardContent>
        )}
      </Card>
    </>
  );
}
