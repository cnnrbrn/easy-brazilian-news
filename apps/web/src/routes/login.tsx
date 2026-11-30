import { createFileRoute } from '@tanstack/react-router';

import { canonicalLink } from '../lib/seo';

// Empty until this page is built; it exists so the header and footer links work.
export const Route = createFileRoute('/login')({
  head: () => ({
    meta: [{ title: 'Log in | Easy Brazilian News' }],
    links: [canonicalLink('/login')],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <main className="page-width pt-xl pb-lg md:pt-14 md:pb-xl">
      <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
        Log in
      </h1>
    </main>
  );
}
