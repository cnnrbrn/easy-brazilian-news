import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';

import { episodesQueryOptions } from '@/api/episodes';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/episodes/')({
  // 'static' returns cached data without refetching; replaces the deprecated ensureQueryData.
  loader: ({ context }) =>
    context.queryClient.query({ ...episodesQueryOptions, staleTime: 'static' }),
  component: EpisodesPage,
  pendingComponent: () => <PageMessage>Loading...</PageMessage>,
  errorComponent: () => <PageMessage>Could not load episodes.</PageMessage>,
});

// Shown in every state, so "New episode" is there even with no episodes yet.
function Header() {
  return (
    <PageHeader
      title="Episodes"
      actions={
        <Button asChild>
          <Link to="/episodes/new">
            <Plus data-icon="inline-start" />
            New episode
          </Link>
        </Button>
      }
    />
  );
}

function PageMessage({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <p className="mt-4">{children}</p>
    </>
  );
}

function EpisodesPage() {
  const { data } = useSuspenseQuery(episodesQueryOptions);

  if (data.length === 0) return <PageMessage>No episodes yet.</PageMessage>;

  return (
    <>
      <Header />
      <ul className="mt-4 divide-y">
        {data.map((episode) => (
          <li key={episode.id} className="flex gap-4 py-2">
            <span className="text-gray-500">{episode.date}</span>
            <Link
              to="/episodes/$id"
              params={{ id: episode.id }}
              className="underline-offset-4 hover:underline"
            >
              {episode.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
