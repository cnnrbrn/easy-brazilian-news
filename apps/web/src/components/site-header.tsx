import { Link } from '@tanstack/react-router';

import { Logo } from './logo';

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-width flex items-center justify-between py-3 md:py-5">
        <Logo />
        {/* Phones get the menu instead, in its own PR. */}
        <nav aria-label="Main" className="hidden items-center gap-lg md:flex">
          <Link to="/how-it-works" className="text-[15px] leading-[18px] font-medium">
            How it works
          </Link>
          <Link
            to="/login"
            className="rounded-md bg-text px-5 py-3 text-[15px] leading-[18px] font-semibold text-bg"
          >
            Log in
          </Link>
        </nav>
      </div>
    </header>
  );
}
