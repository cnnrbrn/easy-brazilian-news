import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ListVideo, Plus } from 'lucide-react';

import { episodesQueryOptions } from '@/api/episodes';
import { EpisodesTable, EpisodesTableSkeleton } from '@/components/episodes-table';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';

export const Route = createFileRoute('/_authed/episodes/')({
  // 'static' returns cached data without refetching; replaces the deprecated ensureQueryData.
  loader: ({ context }) =>
    context.queryClient.query({ ...episodesQueryOptions, staleTime: 'static' }),
  component: EpisodesPage,
  pendingComponent: () => (
    <>
      <Header />
      <EpisodesTableSkeleton />
    </>
  ),
  errorComponent: () => (
    <>
      <Header />
      <p className="mt-6 text-sm text-muted-foreground">Could not load episodes.</p>
    </>
  ),
});

function NewEpisodeButton() {
  return (
    <Button asChild>
      <Link to="/episodes/new">
        <Plus data-icon="inline-start" />
        New episode
      </Link>
    </Button>
  );
}

function Header() {
  return <PageHeader title="Episodes" actions={<NewEpisodeButton />} />;
}

function EpisodesPage() {
  const { data } = useSuspenseQuery(episodesQueryOptions);

  if (data.length === 0) {
    return (
      <>
        <Header />
        <Empty className="mt-6 border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListVideo />
            </EmptyMedia>
            <EmptyTitle>No episodes yet</EmptyTitle>
            <EmptyDescription>Create one from a Portuguese script.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <NewEpisodeButton />
          </EmptyContent>
        </Empty>
      </>
    );
  }

  return (
    <>
      <Header />
      <EpisodesTable episodes={data} />
    </>
  );
}
