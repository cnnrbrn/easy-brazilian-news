import { Link, useLocation, useRouteContext } from '@tanstack/react-router';

import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { ThemeToggle } from './theme-toggle';

// The router sets aria-current="page" on the link to the page you're on.
const navLinkClassName =
  'hidden text-[15px] leading-4.5 font-medium decoration-link decoration-2 underline-offset-8 aria-[current=page]:underline md:block';
const accountButtonClassName =
  'hidden h-11 items-center rounded-md px-5 text-[15px] leading-[18px] font-semibold md:flex';

export function SiteHeader() {
  // Read on the server by the root's beforeLoad, so the first HTML already has the right button.
  const { signedInUser } = useRouteContext({ from: '__root__' });
  const isSignedIn = signedInUser !== null;
  // The path, search and hash of this page, so Log in can bring the reader back to it.
  const currentPath = useLocation({ select: (location) => location.href });

  return (
    <header className="border-b border-line">
      <div className="page-width flex items-center justify-between py-3 md:py-5">
        <Logo />
        <div className="flex items-center gap-sm">
          {/* The links show from tablet up; phones get them in the menu. */}
          <nav aria-label="Main" className="flex items-center gap-lg">
            {/* Current on every page of the list, but not on a single episode. */}
            <Link
              to="/episodes"
              activeOptions={{ exact: true, includeSearch: false }}
              className={navLinkClassName}
            >
              All episodes
            </Link>
            <Link to="/how-it-works" className={navLinkClassName}>
              How it works
            </Link>
            <ThemeToggle />
            {isSignedIn ? (
              <Link to="/account" className={`${accountButtonClassName} border border-line`}>
                Account
              </Link>
            ) : (
              <Link
                to="/login"
                search={{ redirect: currentPath }}
                className={`${accountButtonClassName} bg-text text-bg`}
              >
                Log in
              </Link>
            )}
          </nav>
          <MobileMenu isSignedIn={isSignedIn} currentPath={currentPath} />
        </div>
      </div>
    </header>
  );
}
