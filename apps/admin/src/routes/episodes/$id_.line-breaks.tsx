import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { Word } from '@ebn/contracts';
import { useState, type ReactNode } from 'react';

import { ApiError } from '@/api/api-error';
import { episodeQueryOptions } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';

// The _ in $id_ makes this a separate page, not one rendered inside $id.tsx.
export const Route = createFileRoute('/episodes/$id_/line-breaks')({
  params: {
    parse: ({ id }) => ({ id: Number(id) }),
    stringify: ({ id }) => ({ id: String(id) }),
  },
  loader: async ({ context, params }) => {
    await context.queryClient.query({ ...episodeQueryOptions(params.id), staleTime: 'static' });
    return { crumb: 'Line breaks' };
  },
  component: LineBreaksPage,
  pendingComponent: () => <PageMessage>Loading...</PageMessage>,
  errorComponent: ({ error }) => (
    <PageMessage>
      {error instanceof ApiError && error.status === 404
        ? 'Episode not found.'
        : 'Could not load episode.'}
    </PageMessage>
  ),
});

function PageMessage({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Line breaks" />
      <p className="mt-4">{children}</p>
    </>
  );
}

function LineBreaksPage() {
  const { id } = Route.useParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(id));

  if (!episode.words) {
    return <PageMessage>Generate audio first.</PageMessage>;
  }

  return (
    <>
      <PageHeader
        title={`${episode.title} - Line breaks`}
        description="Click the word that ends each on-screen line."
      />
      {/* key resets the editor's state when moving to another episode. */}
      <LineBreakEditor key={id} words={episode.words} />
    </>
  );
}

function LineBreakEditor({ words }: { words: Word[] }) {
  console.log(words);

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
