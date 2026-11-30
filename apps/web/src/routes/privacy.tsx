import { createFileRoute } from '@tanstack/react-router';

import { canonicalLink } from '../lib/seo';

// Empty until this page is built; it exists so the header and footer links work.
export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [{ title: 'Privacy | Easy Brazilian News' }],
    links: [canonicalLink('/privacy')],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="page-width pt-xl pb-lg md:pt-14 md:pb-xl">
      <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
        Privacy
      </h1>
    </main>
  );
}
