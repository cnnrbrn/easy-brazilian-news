import type { CreateEpisodeInput } from '@ebn/contracts';
import { Link } from '@tanstack/react-router';
import { useRef, useState, type SubmitEvent } from 'react';

import { ApiError } from '@/api/api-error';
import { writeCopy } from '@/api/copy';
import { CopyWriter } from '@/components/copy-writer';
import { ScriptWriterCard } from '@/components/script-writer-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { fieldErrors } from '@/lib/form-errors';

type NewEpisodeFormProps = {
  onSubmit: (input: CreateEpisodeInput) => void;
  // The mutation's error and pending state; the form only displays them.
  error: unknown;
  isPending: boolean;
};

// Only what's needed to save. The summary and meta description are generated on the edit page.
export function NewEpisodeForm({ onSubmit, error, isPending }: NewEpisodeFormProps) {
  const titleRef = useRef<HTMLInputElement>(null);
  const scriptRef = useRef<HTMLTextAreaElement>(null);
  // Generate writes the title from the script, so its button waits for one.
  const [hasScript, setHasScript] = useState(false);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    onSubmit({
      date: String(form.get('date')),
      title: String(form.get('title')),
      script: String(form.get('script')),
    });
  }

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
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
      <Card className="[--card-spacing:--spacing(6)]">
        <CardContent>
          <Field data-invalid={dateErrors.length > 0 || undefined} className="sm:w-48">
            <FieldLabel htmlFor="date">Date</FieldLabel>
            <Input
              id="date"
              name="date"
              type="date"
              required
              aria-invalid={dateErrors.length > 0 || undefined}
              aria-describedby={dateErrors.length > 0 ? 'date-error' : undefined}
            />
            <FieldError id="date-error" errors={dateErrors} />
          </Field>
        </CardContent>
      </Card>

      <ScriptWriterCard
        hasScript={() => (scriptRef.current?.value ?? '') !== ''}
        onWritten={(script) => {
          if (scriptRef.current) scriptRef.current.value = script;
          // Setting the value in code fires no change event.
          setHasScript(script.trim() !== '');
        }}
      />

      <Card className="[--card-spacing:--spacing(6)]">
        <CardHeader className="border-b">
          <CardTitle>Episode</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={titleErrors.length > 0 || undefined}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <CopyWriter
                  write={(provider) =>
                    writeCopy({ field: 'title', provider, script: scriptRef.current?.value ?? '' })
                  }
                  label="Title"
                  hasText={() => (titleRef.current?.value ?? '') !== ''}
                  onWritten={({ text }) => {
                    if (titleRef.current) titleRef.current.value = text;
                  }}
                  disabled={!hasScript}
                />
              </div>
              <Input
                ref={titleRef}
                id="title"
                name="title"
                type="text"
                maxLength={200}
                aria-invalid={titleErrors.length > 0 || undefined}
                aria-describedby={titleErrors.length > 0 ? 'title-error' : undefined}
              />
              <FieldError id="title-error" errors={titleErrors} />
            </Field>

            <Field data-invalid={scriptErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="script">Script</FieldLabel>
              <Textarea
                ref={scriptRef}
                id="script"
                name="script"
                rows={15}
                onChange={(event) => setHasScript(event.target.value.trim() !== '')}
                aria-invalid={scriptErrors.length > 0 || undefined}
                aria-describedby={
                  scriptErrors.length > 0 ? 'script-hint script-error' : 'script-hint'
                }
              />
              <FieldDescription id="script-hint">
                Optional. Put each story&apos;s title on its own line, starting with <code># </code>
                . For example: <code># Terremoto na Colômbia</code>
              </FieldDescription>
              <FieldError id="script-error" errors={scriptErrors} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      {formError && <FieldError>{formError}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" asChild>
          <Link to="/episodes">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Creating...' : 'Create episode'}
        </Button>
      </div>
    </form>
  );
}
