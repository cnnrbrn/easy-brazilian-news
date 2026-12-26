import { SLUG_PATTERN, youtubeTitlePrefixes, type YoutubeTitlePrefix } from '@ebn/contracts';
import { useState } from 'react';

import { writeYoutubeCopy } from '@/api/copy';
import { CopyWriter } from '@/components/copy-writer';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { fieldErrors } from '@/lib/form-errors';
import { prefixOf, swapPrefix } from '@/lib/youtube-title';

// YouTube's limits, and the columns'.
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 5000;

type YoutubeCardProps = {
  episodeId: number;
  // The Slug field as it is now, for the link in the description.
  slug: string;
  // The Summary field's HTML as it is now, for the description.
  summary: () => string;
  hasSummary: boolean;
  hasAudio: boolean;
  defaultTitle: string;
  defaultDescription: string;
  // The save mutation's error, for the field messages.
  error: unknown;
};

// Part of the episode form: both fields are saved with Save changes.
export function YoutubeCard({
  episodeId,
  slug,
  summary,
  hasSummary,
  hasAudio,
  defaultTitle,
  defaultDescription,
  error,
}: YoutubeCardProps) {
  // Controlled, so changing the prefix can rewrite the title, and the count follows every change.
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [prefix, setPrefix] = useState<YoutubeTitlePrefix>(() => prefixOf(defaultTitle));

  function changePrefix(next: YoutubeTitlePrefix) {
    setTitle(swapPrefix(title, prefix, next));
    setPrefix(next);
  }

  // The API refuses to generate without these.
  const missing: string[] = [];
  if (!SLUG_PATTERN.test(slug.trim())) missing.push('a valid slug');
  if (!hasSummary) missing.push('a summary');
  if (!hasAudio) missing.push('the audio');

  const titleErrors = fieldErrors(error, 'youtubeTitle');
  const descriptionErrors = fieldErrors(error, 'youtubeDescription');

  return (
    <Card className="[--card-spacing:--spacing(6)]">
      <CardHeader className="border-b">
        <CardTitle>YouTube</CardTitle>
        <CardDescription>
          {missing.length > 0
            ? `To generate, first add: ${missing.join(', ')}.`
            : 'Built from the summary and the audio.'}
        </CardDescription>
        <CardAction>
          <CopyWriter
            write={(provider) =>
              writeYoutubeCopy(episodeId, { provider, prefix, slug, summary: summary() })
            }
            disabled={missing.length > 0}
            label="YouTube title and description"
            confirmTitle="Replace the YouTube title and description?"
            hasText={() => title !== '' || description !== ''}
            onWritten={(written) => {
              setTitle(written.youtubeTitle);
              setDescription(written.youtubeDescription);
            }}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="youtubeTitlePrefix">Title start</FieldLabel>
            <select
              id="youtubeTitlePrefix"
              value={prefix}
              onChange={(event) => changePrefix(event.target.value as YoutubeTitlePrefix)}
              className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-80 dark:bg-input/30"
            >
              {youtubeTitlePrefixes.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field data-invalid={titleErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="youtubeTitle">YouTube title</FieldLabel>
            <Input
              id="youtubeTitle"
              name="youtubeTitle"
              type="text"
              maxLength={TITLE_MAX}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={titleErrors.length > 0 || undefined}
              aria-describedby={
                titleErrors.length > 0
                  ? 'youtubeTitle-hint youtubeTitle-error'
                  : 'youtubeTitle-hint'
              }
            />
            <FieldDescription id="youtubeTitle-hint">
              Search results cut it off at about 70 characters.{' '}
              <strong>
                {title.length}/{TITLE_MAX}
              </strong>
            </FieldDescription>
            <FieldError id="youtubeTitle-error" errors={titleErrors} />
          </Field>

          <Field data-invalid={descriptionErrors.length > 0 || undefined}>
            <FieldLabel htmlFor="youtubeDescription">YouTube description</FieldLabel>
            <Textarea
              id="youtubeDescription"
              name="youtubeDescription"
              rows={14}
              maxLength={DESCRIPTION_MAX}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={descriptionErrors.length > 0 || undefined}
              aria-describedby={
                descriptionErrors.length > 0 ? 'youtubeDescription-error' : undefined
              }
            />
            <FieldError id="youtubeDescription-error" errors={descriptionErrors} />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
