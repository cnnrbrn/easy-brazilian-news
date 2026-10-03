import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import type { SubmitEvent } from 'react';

import { createEpisode, episodesQueryOptions, type CreateEpisodeInput } from '@/api/episodes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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
      await navigate({ to: '/' });
    },
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const input: CreateEpisodeInput = {
      date: String(form.get('date')),
      title: String(form.get('title')),
      script: String(form.get('script')),
    };

    mutation.mutate(input);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">New episode</h1>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" name="date" type="date" required className="w-fit" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" type="text" required maxLength={200} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="script">Script</Label>
          <Textarea id="script" name="script" required rows={15} />
        </div>

        {/* Disabled while sending, so a double click can't POST twice. */}
        <Button type="submit" disabled={mutation.isPending} className="self-start">
          {mutation.isPending ? 'Creating...' : 'Create episode'}
        </Button>
      </form>
    </>
  );
}
