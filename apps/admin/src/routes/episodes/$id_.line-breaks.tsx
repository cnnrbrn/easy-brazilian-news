import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { ApiError } from '@/api/api-error';
import { episodeQueryOptions } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';

// The _ in $id_ makes this a separate page, not one rendered inside the edit page.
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
      <PageHeader title="Line breaks" description={episode.title} />
      <p className="mt-6 flex flex-wrap gap-x-1 gap-y-2 leading-relaxed">
        {/* Index keys are safe: the words are fixed once audio exists, so the list never reorders. */}
        {episode.words.map((word, index) => (
          <span key={index}>{word.text}</span>
        ))}
      </p>
    </>
  );
}
