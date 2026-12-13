import type { DraftedScript } from '@ebn/contracts';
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
  const [topics, setTopics] = useState('');
  const [spanish, setSpanish] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => draftScript({ storyCount, topics, spanish }),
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
          Reads this week&apos;s articles from the sites&apos; feeds. DeepSeek picks and writes the
          stories, GLM checks them, and the script goes in the Script field below. Uses the Prompts
          page.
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
              Optional. Pasted links are used as they are. Leave it empty and the stories are picked
              from the feeds.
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
                This takes a minute or two.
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

function dollars(amount: number): string {
  return `$${amount.toFixed(4)}`;
}

// What came back with the script: for reading it through, not saved.
function DraftDetails({ drafted }: { drafted: DraftedScript }) {
  const sentences = drafted.stories.flatMap((story) => story.sentences);
  const flagged = sentences.filter((sentence) => sentence.flags.length > 0);
  const changed = sentences.filter((sentence) => sentence.writtenText !== null);

  return (
    <div className="flex flex-col gap-6 text-sm">
      <p>
        Cost: {dollars(drafted.cost.dollars)}{' '}
        <span className="text-muted-foreground">
          (
          {drafted.cost.steps
            .map((line) => `${line.step}, ${line.model}: ${dollars(line.dollars)}`)
            .join('; ')}
          )
        </span>
      </p>

      {drafted.uncheckedReason && (
        <p role="alert" className="text-destructive">
          These stories weren&apos;t checked. {drafted.uncheckedReason} Check every fact against the
          sources before you use them.
        </p>
      )}

      <section>
        <h3 className="font-medium">To look at ({flagged.length})</h3>
        {flagged.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Every sentence passed the checks.</p>
        ) : (
          <ul className="mt-2 flex list-disc flex-col gap-3 pl-5">
            {flagged.map((sentence, index) => (
              <li key={index}>
                <p>{sentence.text}</p>
                <p className="text-destructive">{sentence.flags.join(' ')}</p>
                <p className="text-muted-foreground">
                  Quote: &ldquo;{sentence.quote}&rdquo;{' '}
                  <a
                    href={sentence.source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2"
                  >
                    {sentence.source.title || sentence.source.url}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!drafted.uncheckedReason && (
        <section>
          <h3 className="font-medium">Checker&apos;s changes ({changed.length})</h3>
          {changed.length === 0 ? (
            <p className="mt-2 text-muted-foreground">No changes.</p>
          ) : (
            <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
              {changed.map((sentence, index) => (
                <li key={index}>
                  <span className="text-muted-foreground line-through">{sentence.writtenText}</span>{' '}
                  {sentence.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {drafted.sitesWithoutFeed.length > 0 && (
        <p className="text-muted-foreground">
          No feed found, so not read: {drafted.sitesWithoutFeed.join(', ')}.
        </p>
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
