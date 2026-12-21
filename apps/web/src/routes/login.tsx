import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';

import { LoginForm } from '../components/login/login-form';

export const Route = createFileRoute('/login')({
  // Signing in again would only replace the session the reader already has.
  beforeLoad: ({ context }) => {
    if (context.signedInUser !== null) throw redirect({ to: '/' });
  },
  head: () => ({
    meta: [{ title: 'Log in | Easy Brazilian News' }, { name: 'robots', content: 'noindex' }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  return (
    <main className="page-width pt-10 pb-2xl md:pt-22">
      <div className="mx-auto max-w-100">
        <LoginForm
          heading="Log in"
          intro="New here? The same form creates your account. No password needed."
          headingLevel="h1"
          onSignedIn={() => navigate({ to: '/' })}
        />
      </div>
    </main>
  );
}
