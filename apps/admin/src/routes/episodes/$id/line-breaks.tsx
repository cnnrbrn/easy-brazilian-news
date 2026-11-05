import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { Word } from '@ebn/contracts';
import { memo, useCallback, useState } from 'react';

import { episodeQueryOptions, saveLineBreaks } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

// The episode is loaded by the parent, $id/route.tsx.
export const Route = createFileRoute('/episodes/$id/line-breaks')({
  loader: () => ({ crumb: 'Line breaks' }),
  component: LineBreaksPage,
});

function LineBreaksPage() {
  const { id } = Route.useParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(id));

  return (
    <>
      <PageHeader
        title={`${episode.title} - Line breaks`}
        description="Click the word that ends each on-screen line."
      />
      {episode.words ? (
        // key resets the editor's state when moving to another episode.
        <LineBreakEditor key={id} id={id} words={episode.words} />
      ) : (
        <p className="mt-4">Generate audio first.</p>
      )}
    </>
  );
}

function savedBreaks(words: Word[]) {
  const breaks = new Set<number>();
  words.forEach((word, index) => {
    if (word.lineBreak) breaks.add(index);
  });
  return breaks;
}

function breaksAreDifferent(current: Set<number>, saved: Set<number>) {
  if (current.size !== saved.size) return true;
  for (const index of current) {
    if (!saved.has(index)) return true;
  }
  return false;
}

const WordButton = memo(function WordButton({
  text,
  index,
  isPressed,
  onToggle,
}: {
  text: string;
  index: number;
  isPressed: boolean;
  onToggle: (index: number) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isPressed}
      onClick={() => onToggle(index)}
      className="rounded px-0.5 hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
    >
      {text}
    </button>
  );
});

function LineBreakEditor({ id, words }: { id: number; words: Word[] }) {
  const queryClient = useQueryClient();

  // Lazy: the function runs on the first render only, not on every click.
  const [lineBreaks, setLineBreaks] = useState(() => savedBreaks(words));

  // Derived on every render, not stored, so it can never disagree with the breaks.
  const saved = savedBreaks(words);
  const hasChanges = breaksAreDifferent(lineBreaks, saved);

  const saveMutation = useMutation({
    mutationFn: () => saveLineBreaks(id, { lineBreaks: Array.from(lineBreaks) }),
    onSuccess: (updated) => {
      // The new words become `saved` above, so the Save button hides itself.
      queryClient.setQueryData(episodeQueryOptions(id).queryKey, updated);
    },
  });

  const toggle = useCallback((index: number) => {
    // Copy, never mutate: React compares by reference, so the same Set would skip the re-render.
    setLineBreaks((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  return (
    <>
      {/* Fixed height so the words don't jump when the button appears. */}
      <div className="mt-4 flex h-8 items-center gap-3">
        {hasChanges && (
          <>
            <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
            <span className="text-sm text-muted-foreground">Unsaved changes</span>
          </>
        )}
      </div>
      {saveMutation.isError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {saveMutation.error.message}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-x-1 gap-y-2 leading-relaxed">
        {/* Index keys are safe: the words are fixed once audio exists, so the list never reorders. */}
        {words.map((word, index) => (
          <WordButton
            key={index}
            text={word.text}
            index={index}
            isPressed={lineBreaks.has(index)}
            onToggle={toggle}
          />
        ))}
      </div>
    </>
  );
}
