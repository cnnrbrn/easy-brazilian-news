import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import { createEpisode, episodesQueryOptions } from '@/api/episodes';
import { EpisodeForm } from '@/components/episode-form';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/episodes/new')({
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
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2.5">
        <Link to="/episodes">
          <ArrowLeft data-icon="inline-start" />
          Back to episodes
        </Link>
      </Button>
      <h1 className="text-2xl font-semibold">New episode</h1>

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
