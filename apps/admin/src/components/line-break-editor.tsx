import { saveLineBreaks, episodeQueryOptions } from '@/api/episodes';
import { savedBreaks, breaksAreDifferent, countLongBlocks } from '@/lib/line-breaks';
import type { Word } from '@ebn/contracts';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { memo, useState, useCallback } from 'react';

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
        {longBlocks > 0 && (
          <span role="status" className="text-sm text-destructive">
            Blocks too long for the screen: {longBlocks}. Add more line breaks.
          </span>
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
            isTitle={word.title === true}
            onToggle={toggle}
          />
        ))}
      </div>
    </>
  );
}
