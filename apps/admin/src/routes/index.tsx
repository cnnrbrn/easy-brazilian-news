import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { episodesQueryOptions } from '../api/episodes';

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(episodesQueryOptions),
  component: EpisodesPage,
  pendingComponent: () => <PageMessage>Loading...</PageMessage>,
  errorComponent: () => <PageMessage>Could not load episodes.</PageMessage>,
});

function PageMessage({ children }: { children: ReactNode }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Episodes</h1>
      <p className="mt-4">{children}</p>
    </>
  );
}

function EpisodesPage() {
  const { data } = useSuspenseQuery(episodesQueryOptions);

  if (data.length === 0) return <PageMessage>No episodes yet.</PageMessage>;

  return (
    <>
      <h1 className="text-2xl font-semibold">Episodes</h1>
      <ul className="mt-4 divide-y">
        {data.map((episode) => (
          <li key={episode.id} className="flex gap-4 py-2">
            <span className="text-gray-500">{episode.date}</span>
            <span>{episode.title}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
