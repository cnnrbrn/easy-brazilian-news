import { saveLineBreaks, episodeQueryOptions } from '@/api/episodes';
import { savedBreaks, breaksAreDifferent, countLongBlocks } from '@/lib/line-breaks';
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
      onClick={() => onToggle(index)}
      className={cn(
        'rounded px-0.5 hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground',
        isTitle && 'font-semibold',
      )}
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
  const longBlocks = countLongBlocks(words, lineBreaks);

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
      <div className="mt-6 flex flex-wrap gap-x-1 gap-y-2 leading-relaxed">
        {/* Index keys are safe: the words are fixed once audio exists, so the list never reorders. */}
        {words.map((word, index) => (
          <WordButton
            key={index}
            text={word.text}
            index={index}
            isPressed={lineBreaks.has(index)}
            isTitle={word.title === true}
            onToggle={toggle}
          />
        ))}
      </div>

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
        {longBlocks > 0 && (
          <span role="status" className="text-sm text-destructive">
            Blocks too long for the screen: {longBlocks}. Add more line breaks.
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
