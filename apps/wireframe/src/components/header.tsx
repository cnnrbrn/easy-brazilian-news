import { useState } from 'react';

import { Link, useLocation } from '../router';
import { useAppState } from '../state/store';
import { Dialog } from './dialog';
import { MenuIcon } from './icons';
import { container, smallButton } from './styles';

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-2.5 md:gap-3">
      <span className="size-7 shrink-0 rounded-md bg-box md:size-8" />
      <span className="text-base/5 font-bold md:text-lg/5.5">Easy Brazilian News</span>
    </Link>
  );
}

// Log in goes to the login page, which comes back here afterwards.
function useLoginHref(): string {
  const { href, pathname } = useLocation();
  if (pathname === '/login') return href;
  return `/login?redirect=${encodeURIComponent(href)}`;
}

export function Header() {
  const userEmail = useAppState((current) => current.userEmail);
  const loginHref = useLoginHref();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="border-b border-line">
      <div className={`${container} flex items-center justify-between py-3 md:py-5`}>
        <Logo />

        <nav className="hidden items-center gap-8 md:flex">
          <Link to="/how-it-works" className="text-[15px]/4.5 font-medium">
            How it works
          </Link>
          {userEmail === null ? (
            <Link
              to={loginHref}
              className="rounded-md bg-ink px-5 py-3 text-[15px]/4.5 font-semibold text-white"
            >
              Log in
            </Link>
          ) : (
            <Link to="/account" className="text-[15px]/4.5 font-medium">
              Account
            </Link>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          className="flex items-center gap-2 rounded-md border border-line px-3 py-2 md:hidden"
        >
          <MenuIcon />
          <span className="text-[15px]/4.5 font-medium">Menu</span>
        </button>
      </div>

      {isMenuOpen && (
        <MenuDialog
          isLoggedIn={userEmail !== null}
          loginHref={loginHref}
          onClose={() => setIsMenuOpen(false)}
        />
      )}
    </header>
  );
}

type MenuDialogProps = { isLoggedIn: boolean; loginHref: string; onClose: () => void };

function MenuDialog({ isLoggedIn, loginHref, onClose }: MenuDialogProps) {
  const linkClass = 'block border-b border-line-soft py-4.5 text-lg/5.5 font-medium';

  return (
    <Dialog
      label="Menu"
      onClose={onClose}
      className="m-0 h-svh max-h-none w-full max-w-none bg-white p-0 text-ink"
    >
      <div className="flex h-15.5 items-center justify-between border-b border-line-soft px-5">
        <Logo onClick={onClose} />
        <button type="button" onClick={onClose} className={smallButton}>
          Close
        </button>
      </div>
      <nav className="px-5 py-2">
        <Link to="/how-it-works" onClick={onClose} className={linkClass}>
          How it works
        </Link>
        {isLoggedIn ? (
          <Link to="/account" onClick={onClose} className={linkClass}>
            Account
          </Link>
        ) : (
          <Link to={loginHref} onClick={onClose} className={linkClass}>
            Log in
          </Link>
        )}
      </nav>
    </Dialog>
  );
}
