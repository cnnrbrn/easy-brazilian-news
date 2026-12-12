import { saveLineBreaks, episodeQueryOptions } from '@/api/episodes';
import { savedBreaks, breaksAreDifferent, splitIntoScreens } from '@/lib/line-breaks';
import type { Word } from '@ebn/contracts';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { memo, useState, useCallback, type MouseEvent } from 'react';
import { toast } from 'sonner';

const WordButton = memo(function WordButton({
  text,
  index,
  isPressed,
  isTitle,
  onToggle,
}: {
  text: string;
  index: number;
  isPressed: boolean;
  isTitle: boolean;
  onToggle: (index: number) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isPressed}
      title={isPressed ? 'Join with the next screen' : 'End the screen after this word'}
      onClick={() => onToggle(index)}
      className={cn('rounded px-0.5 hover:bg-muted', isTitle && 'font-semibold')}
    >
      {text}
    </button>
  );
});

export default function LineBreakEditor({ id, words }: { id: number; words: Word[] }) {
  const queryClient = useQueryClient();

  // Lazy: the function runs on the first render only, not on every click.
  const [lineBreaks, setLineBreaks] = useState(() => savedBreaks(words));

  // Derived on every render, not stored, so it can never disagree with the breaks.
  const saved = savedBreaks(words);
  const hasChanges = breaksAreDifferent(lineBreaks, saved);
  const screens = splitIntoScreens(words, lineBreaks);
  const longScreens = screens.filter((screen) => screen.isTooLong).length;

  const saveMutation = useMutation({
    mutationFn: () => saveLineBreaks(id, { lineBreaks: Array.from(lineBreaks) }),
    onSuccess: (updated) => {
      // The new words become `saved` above, so Save turns off again.
      queryClient.setQueryData(episodeQueryOptions(id).queryKey, updated);
    },
  });

  function handleBack(event: MouseEvent<HTMLAnchorElement>) {
    if (!hasChanges) return;
    // Stays on the page, so a stray click can't lose the edits.
    event.preventDefault();
    toast('Save or undo your changes first.');
  }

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
      <ol className="mt-6 divide-y rounded-lg border">
        {/* A screen's first word only moves when the screen before it changes, so it makes a steady key. */}
        {screens.map((screen, screenIndex) => (
          <li
            key={screen.firstIndex}
            className={cn(
              'grid grid-cols-[2rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2',
              screen.isTooLong && 'bg-destructive/5',
            )}
          >
            <span className="text-sm text-muted-foreground tabular-nums">{screenIndex + 1}</span>
            <div className="flex flex-wrap gap-x-1 leading-relaxed">
              {screen.words.map((word, offset) => {
                // Index keys are safe: the words are fixed once audio exists, so the list never reorders.
                const index = screen.firstIndex + offset;
                return (
                  <WordButton
                    key={index}
                    text={word.text}
                    index={index}
                    isPressed={lineBreaks.has(index)}
                    isTitle={word.title === true}
                    onToggle={toggle}
                  />
                );
              })}
            </div>
            <span className="text-sm text-muted-foreground tabular-nums">
              {screen.isTooLong && <span className="mr-2 text-destructive">Too long</span>}
              {screen.isVeryShort && (
                <span className="mr-2 text-amber-700 dark:text-amber-400">Very short</span>
              )}
              {screen.seconds.toFixed(1)}s
            </span>
          </li>
        ))}
      </ol>

      {/* Stuck to the bottom of the screen, so Save is in reach while clicking through a long script. */}
      <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-3 border-t bg-background py-4">
        <Button
          disabled={!hasChanges || saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          {saveMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button variant="outline" asChild>
          <Link to="/episodes/$id" params={{ id }} onClick={handleBack}>
            Back to episode
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">
          {hasChanges ? 'Unsaved changes' : 'All changes saved'}
        </span>
        {longScreens > 0 && (
          <span role="status" className="text-sm text-destructive">
            Screens too long: {longScreens}. Click a word to split them.
          </span>
        )}
        {saveMutation.isError && (
          <span role="alert" className="text-sm text-destructive">
            {saveMutation.error.message}
          </span>
        )}
      </div>
    </>
  );
}
