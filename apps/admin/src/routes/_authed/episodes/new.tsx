import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { createEpisode, episodesQueryOptions } from '@/api/episodes';
import { EpisodeForm } from '@/components/episode-form';
import { PageHeader } from '@/components/page-header';

export const Route = createFileRoute('/_authed/episodes/new')({
  loader: () => ({ crumb: 'New episode' }),
  component: NewEpisodePage,
});

function NewEpisodePage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: createEpisode,
    onSuccess: async () => {
      // The list isn't mounted here; 'all' refetches it now so it opens fresh.
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        refetchType: 'all',
      });
      await navigate({ to: '/episodes' });
    },
  });

  return (
    <>
      <PageHeader title="New episode" />

      <EpisodeForm
        onSubmit={(input) => mutation.mutate(input)}
        error={mutation.error}
        isPending={mutation.isPending}
        submitLabel="Create episode"
        pendingLabel="Creating..."
      />
    </>
  );
}
