import { scriptModels, type DraftedScript, type ScriptModel } from '@ebn/contracts';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { ApiError } from '@/api/api-error';
import { draftScript } from '@/api/scripts';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';

const STORY_COUNTS = [1, 2, 3, 4] as const;
type StoryCount = (typeof STORY_COUNTS)[number];

const MODEL_NAMES: Record<ScriptModel, string> = {
  claude: 'Claude',
  deepseek: 'DeepSeek',
  glm: 'GLM',
};

const selectClassName =
  'h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

type ScriptWriterCardProps = {
  // When the Script field has text, the admin confirms before it's replaced.
  hasScript: () => boolean;
  onWritten: (script: string) => void;
};

// Writes the stories with AI and fills the Script field. Nothing is saved until Create episode.
export function ScriptWriterCard({ hasScript, onWritten }: ScriptWriterCardProps) {
  const [storyCount, setStoryCount] = useState<StoryCount>(3);
  const [writer, setWriter] = useState<ScriptModel>(scriptModels[0]);
  const [checker, setChecker] = useState<ScriptModel>(scriptModels[0]);
  const [topics, setTopics] = useState('');
  const [spanish, setSpanish] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => draftScript({ storyCount, topics, spanish, writer, checker }),
    onSuccess: (drafted) => onWritten(drafted.script),
  });

  let errorMessage: string | undefined;
  if (mutation.error instanceof ApiError) {
    errorMessage = mutation.error.message;
  } else if (mutation.error) {
    errorMessage = 'Could not reach the server.';
  }

  return (
    <Card className="[--card-spacing:--spacing(6)]">
      <CardHeader className="border-b">
        <CardTitle>Write with AI</CardTitle>
        <CardDescription>
          The writer writes the stories, the checker checks them, and the script goes in the Script
          field below. Uses the Prompts page.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-6 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="storyCount">Stories</FieldLabel>
              <select
                id="storyCount"
                value={storyCount}
                onChange={(event) => setStoryCount(Number(event.target.value) as StoryCount)}
                className={selectClassName}
              >
                {STORY_COUNTS.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </Field>

            <Field>
              <FieldLabel htmlFor="writer">Writer</FieldLabel>
              <select
                id="writer"
                value={writer}
                onChange={(event) => setWriter(event.target.value as ScriptModel)}
                className={selectClassName}
              >
                {scriptModels.map((option) => (
                  <option key={option} value={option}>
                    {MODEL_NAMES[option]}
                  </option>
                ))}
              </select>
            </Field>

            <Field>
              <FieldLabel htmlFor="checker">Checker</FieldLabel>
              <select
                id="checker"
                value={checker}
                onChange={(event) => setChecker(event.target.value as ScriptModel)}
                className={selectClassName}
              >
                {scriptModels.map((option) => (
                  <option key={option} value={option}>
                    {MODEL_NAMES[option]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="topics">Topics or links</FieldLabel>
            <Textarea
              id="topics"
              rows={3}
              maxLength={5000}
              value={topics}
              onChange={(event) => setTopics(event.target.value)}
              aria-describedby="topics-hint"
            />
            <FieldDescription id="topics-hint">
              Optional. Leave it empty and the writer picks the stories.
            </FieldDescription>
          </Field>

          <Field orientation="horizontal">
            <input
              id="spanish"
              type="checkbox"
              checked={spanish}
              onChange={(event) => setSpanish(event.target.checked)}
              className="size-4 accent-primary"
            />
            <FieldLabel htmlFor="spanish">Spanish versions, to read through</FieldLabel>
          </Field>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                if (hasScript()) {
                  setConfirmOpen(true);
                } else {
                  mutation.mutate();
                }
              }}
            >
              {mutation.isPending ? 'Writing...' : 'Write with AI'}
            </Button>
            {mutation.isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                This takes a few minutes.
              </p>
            )}
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          )}

          {mutation.data && <DraftDetails drafted={mutation.data} />}
        </FieldGroup>
      </CardContent>

      {/* Controlled, not a trigger: it only opens when the Script field has text. */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the script?</AlertDialogTitle>
            <AlertDialogDescription>
              The new stories go in its place. Nothing is saved until you click Create episode.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => mutation.mutate()}>Replace</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

// What came back with the script: for reading it through, not saved.
function DraftDetails({ drafted }: { drafted: DraftedScript }) {
  return (
    <div className="flex flex-col gap-6 text-sm">
      {drafted.uncheckedReason ? (
        <p role="alert" className="text-destructive">
          These stories weren&apos;t checked. {drafted.uncheckedReason} Check every fact against the
          sources before you use them.
        </p>
      ) : (
        <section>
          <h3 className="font-medium">Checker&apos;s changes</h3>
          {drafted.changes.length === 0 ? (
            <p className="mt-2 text-muted-foreground">No changes.</p>
          ) : (
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
              {drafted.changes.map((change, index) => (
                <li key={index}>
                  {change.change} <span className="text-muted-foreground">{change.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section>
        <h3 className="font-medium">Sources</h3>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
          {drafted.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {source.title || source.url}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {drafted.spanish && (
        <section lang="es">
          <h3 className="font-medium">En español</h3>
          {drafted.spanish.map((story, index) => (
            <div key={index} className="mt-3">
              <h4 className="font-medium">{story.title}</h4>
              <p className="mt-1">{story.sentences.join(' ')}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
