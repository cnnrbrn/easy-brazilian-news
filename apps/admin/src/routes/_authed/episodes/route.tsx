import { createFileRoute } from '@tanstack/react-router';

// Parent of the list, new and edit pages, so they share one "Episodes" crumb.
export const Route = createFileRoute('/_authed/episodes')({
  loader: () => ({ crumb: 'Episodes' }),
});
