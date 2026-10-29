import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { Word } from '@ebn/contracts';
import { useState } from 'react';

import { episodeQueryOptions } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';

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
        <LineBreakEditor key={id} words={episode.words} />
      ) : (
        <p className="mt-4">Generate audio first.</p>
      )}
    </>
  );
}

function LineBreakEditor({ words }: { words: Word[] }) {
  // Lazy: the function runs on the first render only, not on every click.
  const [lineBreaks, setLineBreaks] = useState(
    () => new Set(words.flatMap((word, index) => (word.lineBreak ? [index] : []))),
  );

  function toggle(index: number) {
    // Copy, never mutate: React compares by reference, so the same Set would skip the re-render.
    setLineBreaks((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <div className="mt-6 flex flex-wrap gap-x-1 gap-y-2 leading-relaxed">
      {/* Index keys are safe: the words are fixed once audio exists, so the list never reorders. */}
      {words.map((word, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={lineBreaks.has(index)}
          onClick={() => toggle(index)}
          className="rounded px-0.5 hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {word.text}
        </button>
      ))}
    </div>
  );
}
