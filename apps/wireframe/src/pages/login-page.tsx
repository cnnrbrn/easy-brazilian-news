import { LoginForm } from '../components/login-form';
import { container } from '../components/styles';
import { safeRedirect } from '../lib/safe-redirect';
import { navigate } from '../router';
import { completeLogin } from '../state/store';

// The login visited directly. Afterwards, back to the page in ?redirect=, or home.
export function LoginPage({ redirect }: { redirect: string | null }) {
  function handleSuccess(email: string) {
    completeLogin(email, 'header');
    navigate(safeRedirect(redirect));
  }

  return (
    <main className={`${container} flex grow justify-center py-10 lg:py-16`}>
      <div className="w-full max-w-110">
        <LoginForm reason="header" onSuccess={handleSuccess} />
      </div>
    </main>
  );
}
