import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import type { UpdateEpisodeInput } from '@ebn/contracts';
import { toast } from 'sonner';

import {
  deleteEpisode,
  episodeQueryOptions,
  episodesQueryOptions,
  generateAudio,
  updateEpisode,
} from '@/api/episodes';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PublishStatusBadge, RenderStatusBadge } from '@/components/episode-badges';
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
  const isPublished = episode.status === 'published';
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Stays on the page, so the next step (audio, thumbnail) is still in reach.
  const saveMutation = useMutation({
    mutationFn: (input: UpdateEpisodeInput) => updateEpisode(id, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(episodeQueryOptions(id).queryKey, updated);
      toast.success('Saved');
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        exact: true,
        refetchType: 'all',
      });
    },
  });

  const generateMutation = useMutation({
    // true replaces existing audio (Regenerate), false is the first generation.
    mutationFn: (replace: boolean) => generateAudio(id, replace),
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

  // Stays on the page, so the new status shows straight away.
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
        actions={
          <>
            <RenderStatusBadge renderStatus={episode.renderStatus} />
            <PublishStatusBadge status={episode.status} />
          </>
        }
      />
      {/* Content on the left; the short action cards stay in view beside it on wide screens. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-6">
        <div>
          <EpisodeForm
            episodeId={id}
            defaultValues={{
              date: episode.date,
              title: episode.title,
              slug: episode.slug ?? '',
              script: episode.script,
              summary: episode.summary ?? '',
              metaDescription: episode.metaDescription ?? '',
              youtubeTitle: episode.youtubeTitle ?? '',
              youtubeDescription: episode.youtubeDescription ?? '',
            }}
            scriptLocked={episode.hasAudio}
            onSubmit={(input) => saveMutation.mutate(input)}
            error={saveMutation.error}
            isPending={saveMutation.isPending}
            submitLabel="Save changes"
            pendingLabel="Saving..."
          />

          <ThumbnailCard
            episodeId={id}
            hasThumbnail={episode.hasThumbnail}
            savedVersion={episode.updatedAt}
            // Refetches the episode: hasThumbnail turns true and updatedAt changes, which reloads the image.
            onSaved={() =>
              queryClient.invalidateQueries({ queryKey: episodeQueryOptions(id).queryKey })
            }
          />
        </div>

        <div className="lg:sticky lg:top-0 lg:self-start">
          <Card className="mt-6 [--card-spacing:--spacing(6)]">
            <CardHeader className="border-b">
              <CardTitle>Audio</CardTitle>
              <CardDescription>
                {!episode.hasAudio && 'Generate the voiceover. This locks the script.'}
                {episode.hasAudio && !isPublished && 'Audio generated.'}
                {/* The API refuses too: the YouTube video wouldn't match the transcript any more. */}
                {episode.hasAudio && isPublished && 'Audio generated. Unpublish to regenerate it.'}
              </CardDescription>
              <CardAction>
                {episode.hasAudio ? (
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="outline"
                        disabled={isPublished || generateMutation.isPending}
                      >
                        {generateMutation.isPending ? 'Regenerating...' : 'Regenerate audio'}
                      </Button>
                    }
                    title="Regenerate the audio?"
                    description="This reads the script again with the current voice settings. It clears the line breaks, and the video will need rendering again."
                    confirmLabel="Regenerate"
                    onConfirm={() => generateMutation.mutate(true)}
                  />
                ) : (
                  <Button
                    disabled={generateMutation.isPending}
                    onClick={() => generateMutation.mutate(false)}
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

          <Card className="mt-6 [--card-spacing:--spacing(6)]">
            <CardHeader className="border-b">
              <CardTitle>Video</CardTitle>
              <CardDescription>
                {!episode.hasAudio && 'Generate the audio first.'}
                {episode.hasAudio && episode.renderStatus === 'done' && (
                  <>
                    Rendered to <code>renders/episode-{id}.mp4</code>.
                  </>
                )}
                {episode.hasAudio && episode.renderStatus !== 'done' && (
                  <>
                    Check the line breaks, then run <code>pnpm render {id}</code>.
                  </>
                )}
              </CardDescription>
              {episode.hasAudio && (
                <CardAction>
                  <Button asChild>
                    <Link to="/episodes/$id/line-breaks" params={{ id }}>
                      Edit line breaks
                    </Link>
                  </Button>
                </CardAction>
              )}
            </CardHeader>
          </Card>

          <PublishCard
            episode={episode}
            onSave={(input) => publishMutation.mutate(input)}
            error={publishMutation.error}
            isPending={publishMutation.isPending}
          />

          <Card className="mt-6 ring-destructive/30 [--card-spacing:--spacing(6)]">
            <CardHeader className="border-b">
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
        </div>
      </div>
    </>
  );
}
