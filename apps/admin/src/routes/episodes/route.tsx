import { createFileRoute } from '@tanstack/react-router';

// Parent of the list, new and edit pages, so they share one match for breadcrumbs.
export const Route = createFileRoute('/episodes')({});
