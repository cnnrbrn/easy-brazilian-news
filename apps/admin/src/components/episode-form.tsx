import type { CreateEpisodeInput } from '@ebn/contracts';
import { Link } from '@tanstack/react-router';
import { useRef, type SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { CopyWriter } from '@/components/copy-writer';
import { RichTextEditor, type RichTextEditorHandle } from '@/components/rich-text-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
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
import { fieldErrors } from '@/lib/form-errors';
import { textToParagraphs } from '@/lib/text-to-paragraphs';

type EpisodeFormProps = {
  defaultValues?: CreateEpisodeInput;
  // Only a saved episode has a script on the server for an LLM to write from.
  episodeId?: number;
  // Audio and word timings were generated from this exact script.
  scriptLocked?: boolean;
  onSubmit: (input: CreateEpisodeInput) => void;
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
  const summaryRef = useRef<RichTextEditorHandle>(null);
  const metaDescriptionRef = useRef<HTMLTextAreaElement>(null);

  function confirmReplaceSummary() {
    const isEmpty = summaryRef.current?.isEmpty() ?? true;
    return isEmpty || window.confirm('Replace the summary with a new one?');
  }

  function confirmReplaceMetaDescription() {
    const isEmpty = (metaDescriptionRef.current?.value ?? '') === '';
    return isEmpty || window.confirm('Replace the meta description with a new one?');
  }

  // Fills the field only; nothing is saved until Save changes.
  function fillSummary(text: string) {
    summaryRef.current?.setContent(textToParagraphs(text));
  }

  function fillMetaDescription(text: string) {
    if (metaDescriptionRef.current) metaDescriptionRef.current.value = text;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    onSubmit({
      date: String(form.get('date')),
      title: String(form.get('title')),
      script: String(form.get('script')),
      summary: String(form.get('summary')),
      metaDescription: String(form.get('metaDescription')),
    });
  }

  const dateErrors = fieldErrors(error, 'date');
  const titleErrors = fieldErrors(error, 'title');
  const scriptErrors = fieldErrors(error, 'script');
  const summaryErrors = fieldErrors(error, 'summary');
  const metaDescriptionErrors = fieldErrors(error, 'metaDescription');
  const scriptDescribedBy = [
    scriptLocked ? 'script-lock' : 'script-hint',
    scriptErrors.length > 0 && 'script-error',
  ]
    .filter(Boolean)
    .join(' ');

  // Field errors show under their inputs; anything else shows above the button.
  let formError: string | undefined;
  if (error instanceof ApiError) {
    if (error.fieldErrors.length === 0) formError = error.message;
  } else if (error) {
    // fetch itself threw: the API is down or unreachable.
    formError = 'Could not reach the server.';
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardContent>
          <FieldGroup>
            <div className="grid gap-6 sm:grid-cols-[12rem_1fr]">
              <Field data-invalid={dateErrors.length > 0 || undefined}>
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
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input
                  id="title"
                  name="title"
                  type="text"
                  required
                  maxLength={200}
                  defaultValue={defaultValues?.title}
                  aria-invalid={titleErrors.length > 0 || undefined}
                  aria-describedby={titleErrors.length > 0 ? 'title-error' : undefined}
                />
                <FieldError id="title-error" errors={titleErrors} />
              </Field>
            </div>

            <Field data-invalid={scriptErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="script">Script</FieldLabel>
              <Textarea
                id="script"
                name="script"
                required
                rows={15}
                defaultValue={defaultValues?.script}
                // readOnly, not disabled: disabled fields are left out of FormData.
                readOnly={scriptLocked}
                aria-invalid={scriptErrors.length > 0 || undefined}
                aria-describedby={scriptDescribedBy || undefined}
              />
              {scriptLocked ? (
                <FieldDescription id="script-lock">
                  Locked because audio has been generated from this script.
                </FieldDescription>
              ) : (
                <FieldDescription id="script-hint">
                  Put each story&apos;s title on its own line, starting with <code># </code>. For
                  example: <code># Terremoto na Colômbia</code>
                </FieldDescription>
              )}
              <FieldError id="script-error" errors={scriptErrors} />
            </Field>

            <Field data-invalid={summaryErrors.length > 0 || undefined}>
              {/* Not a label: the editor is a contenteditable div, which a label can't point at. */}
              <FieldTitle id="summary-label">Summary</FieldTitle>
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
              {episodeId !== undefined && (
                <CopyWriter
                  episodeId={episodeId}
                  field="summary"
                  label="Summary"
                  confirmReplace={confirmReplaceSummary}
                  onWritten={fillSummary}
                />
              )}
              <FieldError id="summary-error" errors={summaryErrors} />
            </Field>

            <Field data-invalid={metaDescriptionErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="metaDescription">Meta description</FieldLabel>
              <Textarea
                ref={metaDescriptionRef}
                id="metaDescription"
                name="metaDescription"
                rows={3}
                maxLength={160}
                defaultValue={defaultValues?.metaDescription}
                aria-invalid={metaDescriptionErrors.length > 0 || undefined}
                aria-describedby={
                  metaDescriptionErrors.length > 0
                    ? 'metaDescription-hint metaDescription-error'
                    : 'metaDescription-hint'
                }
              />
              <FieldDescription id="metaDescription-hint">
                In English, for search results. Up to 160 characters.
              </FieldDescription>
              {episodeId !== undefined && (
                <CopyWriter
                  episodeId={episodeId}
                  field="metaDescription"
                  label="Meta description"
                  confirmReplace={confirmReplaceMetaDescription}
                  onWritten={fillMetaDescription}
                />
              )}
              <FieldError id="metaDescription-error" errors={metaDescriptionErrors} />
            </Field>

            {formError && <FieldError>{formError}</FieldError>}
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to="/episodes">Cancel</Link>
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
