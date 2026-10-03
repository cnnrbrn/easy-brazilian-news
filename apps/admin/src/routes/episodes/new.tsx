import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import type { SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { createEpisode, episodesQueryOptions, type CreateEpisodeInput } from '@/api/episodes';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { fieldErrors } from '@/lib/form-errors';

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

  const { error } = mutation;
  const dateErrors = fieldErrors(error, 'date');
  const titleErrors = fieldErrors(error, 'title');
  const scriptErrors = fieldErrors(error, 'script');

  // Field errors show under their inputs; anything else shows above the button.
  let formError: string | undefined;
  if (error instanceof ApiError) {
    if (error.fieldErrors.length === 0) formError = error.message;
  } else if (error) {
    // fetch itself threw: the API is down or unreachable.
    formError = 'Could not reach the server.';
  }

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2.5">
        <Link to="/">
          <ArrowLeft data-icon="inline-start" />
          Back to episodes
        </Link>
      </Button>
      <h1 className="text-2xl font-semibold">New episode</h1>

      <form onSubmit={handleSubmit} className="mt-4">
        <FieldGroup>
          <Field data-invalid={dateErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="date">Date</FieldLabel>
            <Input
              id="date"
              name="date"
              type="date"
              required
              className="w-fit"
              aria-invalid={dateErrors.length > 0 || undefined}
              aria-describedby={dateErrors.length > 0 ? 'date-error' : undefined}
            />
            <FieldError id="date-error" errors={dateErrors} />
          </Field>

          <Field data-invalid={titleErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="title">Title</FieldLabel>
            <Input
              id="title"
              name="title"
              type="text"
              required
              maxLength={200}
              aria-invalid={titleErrors.length > 0 || undefined}
              aria-describedby={titleErrors.length > 0 ? 'title-error' : undefined}
            />
            <FieldError id="title-error" errors={titleErrors} />
          </Field>

          <Field data-invalid={scriptErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="script">Script</FieldLabel>
            <Textarea
              id="script"
              name="script"
              required
              rows={15}
              aria-invalid={scriptErrors.length > 0 || undefined}
              aria-describedby={scriptErrors.length > 0 ? 'script-error' : undefined}
            />
            <FieldError id="script-error" errors={scriptErrors} />
          </Field>

          {formError && <FieldError>{formError}</FieldError>}

          <Button type="submit" disabled={mutation.isPending} className="self-start">
            {mutation.isPending ? 'Creating...' : 'Create episode'}
          </Button>
        </FieldGroup>
      </form>
    </>
  );
}
