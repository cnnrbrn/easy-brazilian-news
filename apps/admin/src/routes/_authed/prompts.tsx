import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { SubmitEvent } from 'react';
import { toast } from 'sonner';

import { ApiError } from '@/api/api-error';
import { saveScriptPrompts, scriptPromptsQueryOptions } from '@/api/script-prompts';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';

export const Route = createFileRoute('/_authed/prompts')({
  loader: async ({ context }) => {
    await context.queryClient.query({ ...scriptPromptsQueryOptions, staleTime: 'static' });
    return { crumb: 'Prompts' };
  },
  component: PromptsPage,
  pendingComponent: () => <p className="mt-4">Loading...</p>,
  errorComponent: () => <p className="mt-4">Could not load the prompts.</p>,
});

// One site per line; blank lines are skipped.
function toSites(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

function PromptsPage() {
  const { data: prompts } = useSuspenseQuery(scriptPromptsQueryOptions);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: saveScriptPrompts,
    onSuccess: (saved) => {
      queryClient.setQueryData(scriptPromptsQueryOptions.queryKey, saved);
      toast.success('Saved');
    },
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    mutation.mutate({
      writerPrompt: String(form.get('writerPrompt')),
      checkerPrompt: String(form.get('checkerPrompt')),
      allowedSites: toSites(String(form.get('allowedSites'))),
    });
  }

  const error = mutation.error;
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : [];
  // Each bad site comes back as allowedSites.<index>, so they're all shown under the one field.
  const siteErrors = fieldErrors.filter((e) => e.field.startsWith('allowedSites'));
  const writerErrors = fieldErrors.filter((e) => e.field === 'writerPrompt');
  const checkerErrors = fieldErrors.filter((e) => e.field === 'checkerPrompt');

  let formError: string | undefined;
  if (error instanceof ApiError) {
    if (error.fieldErrors.length === 0) formError = error.message;
  } else if (error) {
    formError = 'Could not reach the server.';
  }

  return (
    <>
      <PageHeader
        title="Prompts"
        description="For writing scripts with AI. Kept in the database, never in the repo."
      />

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
        <Card className="[--card-spacing:--spacing(6)]">
          <CardHeader className="border-b">
            <CardTitle>Writer</CardTitle>
            <CardDescription>Searches the sites below and writes the stories.</CardDescription>
          </CardHeader>
          <CardContent>
            <Field data-invalid={writerErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="writerPrompt">Writer prompt</FieldLabel>
              <Textarea
                id="writerPrompt"
                name="writerPrompt"
                rows={16}
                defaultValue={prompts.writerPrompt}
                aria-invalid={writerErrors.length > 0 || undefined}
                aria-describedby={writerErrors.length > 0 ? 'writerPrompt-error' : undefined}
              />
              <FieldError id="writerPrompt-error" errors={writerErrors} />
            </Field>
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(6)]">
          <CardHeader className="border-b">
            <CardTitle>Checker</CardTitle>
            <CardDescription>
              Checks the facts and the style rules, fixes the stories and lists each change.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Field data-invalid={checkerErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="checkerPrompt">Checker prompt</FieldLabel>
              <Textarea
                id="checkerPrompt"
                name="checkerPrompt"
                rows={16}
                defaultValue={prompts.checkerPrompt}
                aria-invalid={checkerErrors.length > 0 || undefined}
                aria-describedby={checkerErrors.length > 0 ? 'checkerPrompt-error' : undefined}
              />
              <FieldError id="checkerPrompt-error" errors={checkerErrors} />
            </Field>
          </CardContent>
        </Card>

        <Card className="[--card-spacing:--spacing(6)]">
          <CardHeader className="border-b">
            <CardTitle>Sites</CardTitle>
            <CardDescription>Web search only searches these, for both calls.</CardDescription>
          </CardHeader>
          <CardContent>
            <Field data-invalid={siteErrors.length > 0 || undefined}>
              <FieldLabel htmlFor="allowedSites">Sites</FieldLabel>
              <Textarea
                id="allowedSites"
                name="allowedSites"
                rows={12}
                defaultValue={prompts.allowedSites.join('\n')}
                className="font-mono"
                aria-invalid={siteErrors.length > 0 || undefined}
                aria-describedby={
                  siteErrors.length > 0
                    ? 'allowedSites-hint allowedSites-error'
                    : 'allowedSites-hint'
                }
              />
              <FieldDescription id="allowedSites-hint">
                One per line, without <code>https://</code>. For example:{' '}
                <code>brasildefato.com.br</code>
              </FieldDescription>
              <FieldError id="allowedSites-error" errors={siteErrors} />
            </Field>
          </CardContent>
        </Card>

        {formError && <FieldError>{formError}</FieldError>}
        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save prompts'}
          </Button>
        </div>
      </form>
    </>
  );
}
