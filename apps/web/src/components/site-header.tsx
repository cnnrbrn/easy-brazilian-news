import { Link, useRouteContext } from '@tanstack/react-router';

import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { ThemeToggle } from './theme-toggle';

const accountButtonClassName =
  'hidden h-11 items-center rounded-md px-5 text-[15px] leading-[18px] font-semibold md:flex';

export function SiteHeader() {
  // Read on the server by the root's beforeLoad, so the first HTML already has the right button.
  const { signedInUser } = useRouteContext({ from: '__root__' });
  const isSignedIn = signedInUser !== null;

  return (
    <header className="border-b border-line">
      <div className="page-width flex items-center justify-between py-3 md:py-5">
        <Logo />
        <div className="flex items-center gap-sm">
          {/* The links show from tablet up; phones get them in the menu. */}
          <nav aria-label="Main" className="flex items-center gap-lg">
            <Link
              to="/how-it-works"
              className="hidden text-[15px] leading-4.5 font-medium md:block"
            >
              How it works
            </Link>
            <ThemeToggle />
            {isSignedIn ? (
              <Link to="/account" className={`${accountButtonClassName} border border-line`}>
                Account
              </Link>
            ) : (
              <Link to="/login" className={`${accountButtonClassName} bg-text text-bg`}>
                Log in
              </Link>
            )}
          </nav>
          <MobileMenu isSignedIn={isSignedIn} />
        </div>
      </div>
    </header>
  );
}
