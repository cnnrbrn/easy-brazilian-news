import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { createEpisode, episodeQueryOptions, episodesQueryOptions } from '@/api/episodes';
import { NewEpisodeForm } from '@/components/new-episode-form';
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
    // Opens the edit page, where the site text is generated from the saved script.
    onSuccess: async (created) => {
      // The response is the whole episode, so the edit page opens without fetching it again.
      queryClient.setQueryData(episodeQueryOptions(created.id).queryKey, created);
      // The list isn't mounted here; 'all' refetches it now so it opens fresh.
      // exact: the episode just cached is under ['episodes'] too, and needs no refetch.
      await queryClient.invalidateQueries({
        queryKey: episodesQueryOptions.queryKey,
        exact: true,
        refetchType: 'all',
      });
      await navigate({ to: '/episodes/$id', params: { id: created.id } });
    },
  });

  return (
    <>
      <PageHeader title="New episode" />

      <NewEpisodeForm
        onSubmit={(input) => mutation.mutate(input)}
        error={mutation.error}
        isPending={mutation.isPending}
      />
    </>
  );
}
