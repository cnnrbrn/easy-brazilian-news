import type { GenerateThumbnailsInput } from '@ebn/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { generateThumbnails, saveThumbnail } from '@/api/thumbnails';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

// The API's limit for a thumbnail upload, which is also YouTube's.
const MAX_BYTES = 2 * 1024 * 1024;

// Same as the API's limit; longer headlines don't fit at thumbnail size.
const HEADLINE_MAX = 40;
// Same as the API's limit.
const DIRECTION_MAX = 300;

// Every 4 base64 characters hold 3 bytes; "=" at the end is padding, not data.
function base64Bytes(base64: string): number {
  let padding = 0;
  if (base64.endsWith('==')) padding = 2;
  else if (base64.endsWith('=')) padding = 1;
  return (base64.length * 3) / 4 - padding;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function errorText(error: unknown): string | undefined {
  if (error instanceof ApiError) return error.message;
  if (error) return 'Could not reach the server.';
  return undefined;
}

type ThumbnailCardProps = {
  episodeId: number;
  hasThumbnail: boolean;
  // The episode's updatedAt. Saving changes it, so the image URL changes and the browser reloads it.
  savedVersion: string;
  onSaved: () => void;
};

// Asks OpenAI for three thumbnails from an English headline, and saves the one the admin picks.
export function ThumbnailCard({
  episodeId,
  hasThumbnail,
  savedVersion,
  onSaved,
}: ThumbnailCardProps) {
  const [headlineLength, setHeadlineLength] = useState(0);

  const saveMutation = useMutation({
    mutationFn: ({ base64 }: { index: number; base64: string }) => saveThumbnail(episodeId, base64),
    onSuccess: onSaved,
  });

  const generateMutation = useMutation({
    mutationFn: (input: GenerateThumbnailsInput) => generateThumbnails(episodeId, input),
    // New candidates: the last "Saved" mark belonged to the old ones.
    onMutate: () => saveMutation.reset(),
  });

  const candidates = generateMutation.data?.thumbnails ?? [];
  const savedIndex = saveMutation.isSuccess ? saveMutation.variables.index : undefined;
  const errorMessage = errorText(generateMutation.error) ?? errorText(saveMutation.error);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const headline = String(form.get('headline')).trim();
    const direction = String(form.get('direction')).trim();
    generateMutation.mutate({ headline, direction });
  }

  return (
    <Card className="mt-6 [--card-spacing:--spacing(6)]">
      <CardHeader className="border-b">
        <CardTitle>YouTube thumbnail</CardTitle>
        <CardDescription>
          {hasThumbnail
            ? 'Thumbnail saved. Generate again to replace it.'
            : 'Type the main story in English, then pick one of three.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {hasThumbnail && (
          <figure className="flex flex-col gap-2 sm:w-1/3">
            <img
              src={`/api/admin/episodes/${episodeId}/thumbnail?v=${encodeURIComponent(savedVersion)}`}
              alt="The saved thumbnail"
              className="aspect-video w-full rounded-md border"
            />
            <figcaption className="text-sm text-muted-foreground">Current thumbnail</figcaption>
          </figure>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="headline">Headline</FieldLabel>
            <Input
              id="headline"
              name="headline"
              required
              maxLength={HEADLINE_MAX}
              placeholder="Landslides in Petrópolis"
              onChange={(event) => setHeadlineLength(event.target.value.length)}
              aria-describedby="headline-hint"
            />
            <FieldDescription id="headline-hint">
              The main story in English, 2 to 5 words.{' '}
              <strong>
                {headlineLength}/{HEADLINE_MAX}
              </strong>
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="direction">Direction (optional)</FieldLabel>
            <Textarea
              id="direction"
              name="direction"
              maxLength={DIRECTION_MAX}
              placeholder="A judge's gavel. No laptops."
              aria-describedby="direction-hint"
            />
            <FieldDescription id="direction-hint">
              What to draw or leave out, in English. Change it to get new drawings: the same input
              gives nearly the same images.
            </FieldDescription>
          </Field>
          <Button type="submit" disabled={generateMutation.isPending} className="self-end">
            {generateMutation.isPending ? 'Generating... (about 30s)' : 'Generate'}
          </Button>
        </form>

        {errorMessage && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        {candidates.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-3">
            {candidates.map((base64, index) => {
              const bytes = base64Bytes(base64);
              const tooBig = bytes > MAX_BYTES;

              return (
                <li key={index} className="flex flex-col gap-2">
                  <img
                    src={`data:image/png;base64,${base64}`}
                    alt={`Thumbnail option ${index + 1}`}
                    className="aspect-video w-full rounded-md border"
                  />
                  <p className={`text-sm ${tooBig ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {formatSize(bytes)}
                    {tooBig && ', over the 2 MB limit'}
                  </p>
                  {savedIndex === index ? (
                    <p className="text-sm font-medium">Saved</p>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={tooBig || saveMutation.isPending}
                      onClick={() => saveMutation.mutate({ index, base64 })}
                    >
                      {saveMutation.isPending && saveMutation.variables.index === index
                        ? 'Saving...'
                        : 'Use this one'}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
