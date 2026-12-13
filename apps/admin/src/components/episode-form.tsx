import { slugify, type CreateEpisodeInput, type UpdateEpisodeInput } from '@ebn/contracts';
import { Link } from '@tanstack/react-router';
import { useRef, useState, type SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { writeCopy } from '@/api/copy';
import { CopyWriter } from '@/components/copy-writer';
import { RichTextEditor, type RichTextEditorHandle } from '@/components/rich-text-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { YoutubeCard } from '@/components/youtube-card';
import { fieldErrors } from '@/lib/form-errors';
import { textToParagraphs } from '@/lib/text-to-paragraphs';

// Google cuts descriptions off around here; the database column is this long too.
const META_DESCRIPTION_MAX = 160;

// The slug and YouTube fields only exist on a saved episode, so a new one never sends them.
export type EpisodeFormValues = CreateEpisodeInput &
  Pick<UpdateEpisodeInput, 'slug' | 'youtubeTitle' | 'youtubeDescription'>;

type EpisodeFormProps = {
  defaultValues?: EpisodeFormValues;
  // Only a saved episode has a script on the server for an LLM to write from.
  episodeId?: number;
  // Audio and word timings were generated from this exact script.
  scriptLocked?: boolean;
  onSubmit: (input: EpisodeFormValues) => void;
  // The mutation's error and pending state; the form only displays them.
  error: unknown;
  isPending: boolean;
  submitLabel: string;
  pendingLabel: string;
};

export function EpisodeForm({
  defaultValues,
  episodeId,
  scriptLocked = false,
  onSubmit,
  error,
  isPending,
  submitLabel,
  pendingLabel,
}: EpisodeFormProps) {
  const titleRef = useRef<HTMLInputElement>(null);
  const slugRef = useRef<HTMLInputElement>(null);
  const scriptRef = useRef<HTMLTextAreaElement>(null);
  const summaryRef = useRef<RichTextEditorHandle>(null);
  const metaDescriptionRef = useRef<HTMLTextAreaElement>(null);
  const [showWholeScript, setShowWholeScript] = useState(false);
  // Generate writes from the script, so its buttons wait for one.
  const [hasScript, setHasScript] = useState((defaultValues?.script ?? '') !== '');
  const [hasTitle, setHasTitle] = useState((defaultValues?.title ?? '') !== '');
  const [metaDescriptionLength, setMetaDescriptionLength] = useState(
    defaultValues?.metaDescription?.length ?? 0,
  );

  // Generate writes from the Script field as it is now, unsaved edits included.
  function scriptText() {
    return scriptRef.current?.value ?? '';
  }

  function titleHasText() {
    return (titleRef.current?.value ?? '') !== '';
  }

  function summaryHasText() {
    const isEmpty = summaryRef.current?.isEmpty() ?? true;
    return !isEmpty;
  }

  function metaDescriptionHasText() {
    return (metaDescriptionRef.current?.value ?? '') !== '';
  }

  // Fills the field only; nothing is saved until Save changes.
  function fillTitle(text: string) {
    if (titleRef.current) titleRef.current.value = text;
    // Setting the value in code fires no change event.
    setHasTitle(text.trim() !== '');
  }

  function fillSlugFromTitle() {
    if (slugRef.current) slugRef.current.value = slugify(titleRef.current?.value ?? '');
  }

  function fillSummary(text: string) {
    summaryRef.current?.setContent(textToParagraphs(text));
  }

  function fillMetaDescription(text: string) {
    if (metaDescriptionRef.current) metaDescriptionRef.current.value = text;
    // Setting the value in code fires no change event, so the count is updated here.
    setMetaDescriptionLength(text.length);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    onSubmit({
      date: String(form.get('date')),
      title: String(form.get('title')),
      ...(form.has('slug') && { slug: String(form.get('slug')) }),
      script: String(form.get('script')),
      summary: String(form.get('summary')),
      metaDescription: String(form.get('metaDescription')),
      ...(form.has('youtubeTitle') && {
        youtubeTitle: String(form.get('youtubeTitle')),
        youtubeDescription: String(form.get('youtubeDescription')),
      }),
    });
  }

  const dateErrors = fieldErrors(error, 'date');
  const titleErrors = fieldErrors(error, 'title');
  const slugErrors = fieldErrors(error, 'slug');
  const scriptErrors = fieldErrors(error, 'script');
  const summaryErrors = fieldErrors(error, 'summary');
  const metaDescriptionErrors = fieldErrors(error, 'metaDescription');
  const scriptDescribedBy = [
    scriptLocked ? 'script-lock' : 'script-hint',
    scriptErrors.length > 0 && 'script-error',
  ]
    .filter(Boolean)
    .join(' ');

  // Locked, the script reads as text rather than an input, a few lines high until Show all.
  let scriptClassName: string | undefined;
  if (scriptLocked) {
    scriptClassName = 'resize-none border-transparent bg-muted dark:bg-muted';
    if (!showWholeScript) scriptClassName += ' max-h-32';
  }

  // Field errors show under their inputs; anything else shows above the button.
  let formError: string | undefined;
  if (error instanceof ApiError) {
    if (error.fieldErrors.length === 0) formError = error.message;
  } else if (error) {
    // fetch itself threw: the API is down or unreachable.
    formError = 'Could not reach the server.';
  }

  return (
    // One card per job, and one Save for all of them below.
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader className="border-b">
          <CardTitle>Episode</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={dateErrors.length > 0 || undefined} className="sm:w-48">
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <Input
                id="date"
                name="date"
                type="date"
                required
                defaultValue={defaultValues?.date}
                aria-invalid={dateErrors.length > 0 || undefined}
                aria-describedby={dateErrors.length > 0 ? 'date-error' : undefined}
              />
              <FieldError id="date-error" errors={dateErrors} />
            </Field>

            <Field data-invalid={titleErrors.length > 0 || undefined}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="title">Title</FieldLabel>
                {episodeId !== undefined && (
                  <CopyWriter
                    write={(provider) =>
                      writeCopy({ field: 'title', provider, script: scriptText() })
                    }
                    label="Title"
                    hasText={titleHasText}
                    onWritten={({ text }) => fillTitle(text)}
                    disabled={!hasScript}
                  />
                )}
              </div>
              <Input
                ref={titleRef}
                id="title"
                name="title"
                type="text"
                maxLength={200}
                defaultValue={defaultValues?.title}
                onChange={(event) => setHasTitle(event.target.value.trim() !== '')}
                aria-invalid={titleErrors.length > 0 || undefined}
                aria-describedby={titleErrors.length > 0 ? 'title-error' : undefined}
              />
              <FieldError id="title-error" errors={titleErrors} />
            </Field>

            <Field data-invalid={slugErrors.length > 0 || undefined}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="slug">Slug</FieldLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={fillSlugFromTitle}
                  disabled={!hasTitle}
                >
                  From title
                </Button>
              </div>
              <Input
                ref={slugRef}
                id="slug"
                name="slug"
                type="text"
                maxLength={200}
                defaultValue={defaultValues?.slug}
                aria-invalid={slugErrors.length > 0 || undefined}
                aria-describedby={slugErrors.length > 0 ? 'slug-hint slug-error' : 'slug-hint'}
              />
              <FieldDescription id="slug-hint">
                The episode&apos;s address on the site. Changing it after publishing breaks old
                links.
              </FieldDescription>
              <FieldError id="slug-error" errors={slugErrors} />
            </Field>

            <Field data-invalid={scriptErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="script">Script</FieldLabel>
              <Textarea
                ref={scriptRef}
                onChange={(event) => setHasScript(event.target.value.trim() !== '')}
                id="script"
                name="script"
                rows={15}
                defaultValue={defaultValues?.script}
                // readOnly, not disabled: disabled fields are left out of FormData.
                readOnly={scriptLocked}
                className={scriptClassName}
                aria-invalid={scriptErrors.length > 0 || undefined}
                aria-describedby={scriptDescribedBy || undefined}
              />
              {scriptLocked ? (
                <div className="flex items-center justify-between gap-2">
                  <FieldDescription id="script-lock">
                    Locked because audio has been generated from this script.
                  </FieldDescription>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="w-auto"
                    onClick={() => setShowWholeScript(!showWholeScript)}
                  >
                    {showWholeScript ? 'Show less' : 'Show all'}
                  </Button>
                </div>
              ) : (
                <FieldDescription id="script-hint">
                  Put each story&apos;s title on its own line, starting with <code># </code>. For
                  example: <code># Terremoto na Colômbia</code>
                </FieldDescription>
              )}
              <FieldError id="script-error" errors={scriptErrors} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader className="border-b">
          <CardTitle>Site text</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={summaryErrors.length > 0 || undefined}>
              {/* The LLM controls sit on the label row, so it's clear which field they fill. */}
              <div className="flex items-center justify-between gap-2">
                {/* Not a label: the editor is a contenteditable div, which a label can't point at. */}
                <FieldTitle id="summary-label">Summary</FieldTitle>
                {episodeId !== undefined && (
                  <CopyWriter
                    write={(provider) =>
                      writeCopy({ field: 'summary', provider, script: scriptText() })
                    }
                    label="Summary"
                    hasText={summaryHasText}
                    onWritten={({ text }) => fillSummary(text)}
                    disabled={!hasScript}
                  />
                )}
              </div>
              <RichTextEditor
                ref={summaryRef}
                name="summary"
                labelId="summary-label"
                defaultValue={defaultValues?.summary}
                invalid={summaryErrors.length > 0}
                describedBy={
                  summaryErrors.length > 0 ? 'summary-hint summary-error' : 'summary-hint'
                }
              />
              <FieldDescription id="summary-hint">
                In English. Shown next to the video.
              </FieldDescription>
              <FieldError id="summary-error" errors={summaryErrors} />
            </Field>

            <Field data-invalid={metaDescriptionErrors.length > 0 || undefined}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="metaDescription">Meta description</FieldLabel>
                {episodeId !== undefined && (
                  <CopyWriter
                    write={(provider) =>
                      writeCopy({ field: 'metaDescription', provider, script: scriptText() })
                    }
                    label="Meta description"
                    hasText={metaDescriptionHasText}
                    onWritten={({ text }) => fillMetaDescription(text)}
                    disabled={!hasScript}
                  />
                )}
              </div>
              <Textarea
                ref={metaDescriptionRef}
                id="metaDescription"
                name="metaDescription"
                rows={3}
                maxLength={META_DESCRIPTION_MAX}
                defaultValue={defaultValues?.metaDescription}
                onChange={(event) => setMetaDescriptionLength(event.target.value.length)}
                aria-invalid={metaDescriptionErrors.length > 0 || undefined}
                aria-describedby={
                  metaDescriptionErrors.length > 0
                    ? 'metaDescription-hint metaDescription-error'
                    : 'metaDescription-hint'
                }
              />
              <FieldDescription id="metaDescription-hint">
                In English, for search results.{' '}
                <strong>
                  {metaDescriptionLength}/{META_DESCRIPTION_MAX}
                </strong>
              </FieldDescription>
              <FieldError id="metaDescription-error" errors={metaDescriptionErrors} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {episodeId !== undefined && (
        <YoutubeCard
          episodeId={episodeId}
          slug={() => slugRef.current?.value ?? ''}
          defaultTitle={defaultValues?.youtubeTitle ?? ''}
          defaultDescription={defaultValues?.youtubeDescription ?? ''}
          error={error}
        />
      )}

      {formError && <FieldError>{formError}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <Link to="/episodes">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
