import { createFileRoute } from '@tanstack/react-router';

import { LoginForm } from '../components/login-form';

export const Route = createFileRoute('/login')({
  head: () => ({
    meta: [{ title: 'Log in | Easy Brazilian News' }, { name: 'robots', content: 'noindex' }],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <main className="page-width pt-10 pb-2xl md:pt-[88px]">
      <div className="mx-auto flex max-w-[400px] flex-col gap-md">
        <div className="flex flex-col gap-sm pb-sm">
          <h1 className="font-heading text-[36px]/[40px] font-semibold tracking-tight">Log in</h1>
          <p className="text-base/base text-muted">
            New here? The same form creates your account. No password needed.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
