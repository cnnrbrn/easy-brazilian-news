import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';

import { DeleteAccount } from '../components/delete-account';
import { authClient } from '../lib/auth-client';

export const Route = createFileRoute('/account')({
  // The root's beforeLoad has already read the session into the context.
  beforeLoad: ({ context }) => {
    if (context.signedInUser === null) {
      throw redirect({ to: '/login', search: { redirect: '/account' } });
    }
    // Returned again so the page's context has the user without the null.
    return { signedInUser: context.signedInUser };
  },
  head: () => ({
    meta: [{ title: 'Account | Easy Brazilian News' }, { name: 'robots', content: 'noindex' }],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { signedInUser } = Route.useRouteContext();
  const navigate = useNavigate();

  async function logOut() {
    await authClient.signOut();
    // Navigating runs the root's beforeLoad again, so the header sees the reader is signed out.
    await navigate({ to: '/' });
  }

  return (
    <main className="page-width pt-10 pb-2xl md:pt-22">
      <div className="mx-auto flex max-w-100 flex-col gap-5">
        <div className="flex flex-col gap-sm pb-sm">
          <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
            Account
          </h1>
          <p className="text-base/base">{signedInUser.email}</p>
        </div>
        <button
          type="button"
          onClick={logOut}
          className="h-12 rounded-md border border-line text-base/sm font-medium"
        >
          Log out
        </button>
        <hr className="border-line" />
        <DeleteAccount />
      </div>
    </main>
  );
}
