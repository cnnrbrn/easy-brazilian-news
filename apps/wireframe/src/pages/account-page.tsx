import { container, secondaryButton } from '../components/styles';
import { navigate } from '../router';
import {
  deleteAccount,
  logOut,
  setSubscribed,
  showToast,
  useAppState,
  useIsSubscribed,
} from '../state/store';
import { LoginPage } from './login-page';

function handleLogOut() {
  logOut();
  navigate('/');
  showToast("You're logged out.");
}

function handleDelete() {
  if (!window.confirm("Delete your account and email address? This can't be undone.")) return;
  deleteAccount();
  navigate('/');
  showToast('Your account is deleted.');
}

export function AccountPage() {
  const userEmail = useAppState((current) => current.userEmail);
  const isSubscribed = useIsSubscribed();

  if (userEmail === null) return <LoginPage redirect="/account" />;

  return (
    <main className={`${container} flex max-w-160 grow flex-col gap-8 py-8 lg:py-12`}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px]/8.5 font-bold">Account</h1>
        <p className="text-[15px]/4.5 text-muted">{userEmail}</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg/5.5 font-semibold">Emails</h2>
        <div className="flex items-center justify-between gap-4">
          <span id="email-setting" className="text-[15px]/5">
            Email me when a new episode is out
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isSubscribed}
            aria-labelledby="email-setting"
            onClick={() => setSubscribed(!isSubscribed)}
            className={`flex h-6 w-11 shrink-0 rounded-xl p-0.5 ${isSubscribed ? 'justify-end bg-ink' : 'justify-start bg-line'}`}
          >
            <span className="size-5 rounded-full bg-white" />
          </button>
        </div>
      </section>

      <button type="button" onClick={handleLogOut} className={secondaryButton}>
        Log out
      </button>

      <section className="flex flex-col gap-2.5 border-t border-line-soft pt-6">
        <h2 className="text-lg/5.5 font-semibold">Delete account</h2>
        <p className="text-[15px]/5 text-muted">
          Deletes your account and email address. This can't be undone.
        </p>
        <button type="button" onClick={handleDelete} className={secondaryButton}>
          Delete account
        </button>
      </section>
    </main>
  );
}
