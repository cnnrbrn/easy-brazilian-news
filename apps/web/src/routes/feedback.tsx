import { createFileRoute } from '@tanstack/react-router';

import { pageHead } from '../lib/seo';

// Empty until this page is built; it exists so the header and footer links work.
export const Route = createFileRoute('/feedback')({
  head: () =>
    pageHead({ title: 'Send feedback | Easy Brazilian News', path: '/feedback', noindex: true }),
  component: FeedbackPage,
});

function FeedbackPage() {
  return (
    <main className="page-width pt-xl pb-lg md:pt-14 md:pb-xl">
      <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
        Send feedback
      </h1>
    </main>
  );
}
