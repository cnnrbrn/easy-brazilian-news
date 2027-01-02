import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';

import { LoginForm } from '../components/login/login-form';
import { safeRedirectPath } from '../lib/safe-redirect-path';

export const Route = createFileRoute('/login')({
  // ?redirect= is the page to go back to. Anything that would leave the site is dropped, or
  // /login?redirect=https://evil.com would send people there straight after they sign in.
  validateSearch: (search): { redirect?: string } => {
    const path = safeRedirectPath(search.redirect);
    // Not {}: the router merges this over the raw search, so the bad address would stay.
    return { redirect: path ?? undefined };
  },
  // Signing in again would only replace the session the reader already has.
  beforeLoad: ({ context, search }) => {
    if (context.signedInUser !== null) throw redirect({ href: search.redirect ?? '/' });
  },
  head: () => ({
    meta: [{ title: 'Log in | Easy Brazilian News' }, { name: 'robots', content: 'noindex' }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { redirect: pathAfterSignIn } = Route.useSearch();

  return (
    <main className="page-width pt-10 pb-2xl md:pt-22">
      <div className="mx-auto max-w-100">
        <LoginForm
          heading="Log in"
          intro="New here? The same form creates your account. No password needed."
          headingLevel="h1"
          onSignedIn={() => navigate({ href: pathAfterSignIn ?? '/' })}
        />
      </div>
    </main>
  );
}
