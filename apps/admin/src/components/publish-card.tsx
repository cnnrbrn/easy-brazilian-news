import type { EpisodeDetail, UpdateEpisodeInput } from '@ebn/contracts';
import type { SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { fieldErrors } from '@/lib/form-errors';

type PublishCardProps = {
  episode: EpisodeDetail;
  onSave: (input: UpdateEpisodeInput) => void;
  // The mutation's error and pending state; the card only displays them.
  error: unknown;
  isPending: boolean;
};

export function PublishCard({ episode, onSave, error, isPending }: PublishCardProps) {
  const isPublished = episode.status === 'published';

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const youtubeUrl = String(new FormData(event.currentTarget).get('youtubeUrl')).trim();
    const input: UpdateEpisodeInput = { status: 'published' };
    // Left out when empty: the API then says the URL is missing, instead of "invalid URL".
    if (youtubeUrl) input.youtubeUrl = youtubeUrl;
    onSave(input);
  }

  const submitLabel = isPublished ? 'Save link' : 'Publish';
  const urlErrors = fieldErrors(error, 'youtubeUrl');
  // Anything that isn't about the field, such as "Add the YouTube URL before publishing".
  const formError =
    error instanceof ApiError && error.fieldErrors.length === 0 ? error.message : undefined;

  return (
    <form onSubmit={handleSubmit}>
      <Card className="mt-6 [--card-spacing:--spacing(6)]">
        <CardHeader className="border-b">
          <CardTitle>Publish</CardTitle>
          <CardDescription>
            {isPublished
              ? 'Published: the episode is on the site.'
              : 'Upload the video to YouTube, then paste its link here.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Field data-invalid={urlErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="youtubeUrl">YouTube URL</FieldLabel>
            <Input
              id="youtubeUrl"
              name="youtubeUrl"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              defaultValue={episode.youtubeUrl ?? ''}
              aria-invalid={urlErrors.length > 0 || undefined}
              aria-describedby={urlErrors.length > 0 ? 'youtubeUrl-error' : undefined}
            />
            <FieldError id="youtubeUrl-error" errors={urlErrors} />
          </Field>
        </CardContent>
        <CardFooter className="flex-col items-start gap-3">
          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}
          <div className="flex gap-3">
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : submitLabel}
            </Button>
            {isPublished && (
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onSave({ status: 'draft' })}
              >
                Unpublish
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </form>
  );
}
