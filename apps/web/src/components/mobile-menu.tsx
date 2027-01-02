import { Link } from '@tanstack/react-router';
import { useRef } from 'react';

import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

const buttonClassName =
  'flex h-11 items-center gap-sm rounded-md border border-line px-3 text-[15px] leading-[18px] font-medium';
// The router sets aria-current="page" on the link to the page you're on.
const linkClassName =
  'flex h-3xl items-center border-b border-line text-lg font-medium aria-[current=page]:border-b-2 aria-[current=page]:border-link';

// A modal <dialog>: the browser closes it on Escape, keeps Tab inside it, makes the page behind
// unclickable and returns focus to the Menu button on close.
export function MobileMenu({
  isSignedIn,
  currentPath,
}: {
  isSignedIn: boolean;
  currentPath: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function openMenu() {
    dialogRef.current?.showModal();
  }

  function closeMenu() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        aria-haspopup="dialog"
        className={`${buttonClassName} md:hidden`}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        Menu
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        className="m-0 size-full max-h-none max-w-none bg-bg p-0 text-text"
      >
        {/* The same bar as the header, so opening the menu only swaps Menu for Close. */}
        <div className="border-b border-line">
          <div className="page-width flex items-center justify-between py-3">
            <Logo onClick={closeMenu} />
            <div className="flex items-center gap-sm">
              <ThemeToggle />
              <button type="button" onClick={closeMenu} className={buttonClassName}>
                Close
              </button>
            </div>
          </div>
        </div>
        <nav aria-label="Menu" className="page-width flex flex-col py-sm">
          {/* Current on every page of the list, but not on a single episode. */}
          <Link
            to="/episodes"
            activeOptions={{ exact: true, includeSearch: false }}
            onClick={closeMenu}
            className={linkClassName}
          >
            All episodes
          </Link>
          <Link to="/how-it-works" onClick={closeMenu} className={linkClassName}>
            How it works
          </Link>
          {isSignedIn ? (
            <Link to="/account" onClick={closeMenu} className={linkClassName}>
              Account
            </Link>
          ) : (
            <Link
              to="/login"
              search={{ redirect: currentPath }}
              activeOptions={{ includeSearch: false }}
              onClick={closeMenu}
              className={linkClassName}
            >
              Log in
            </Link>
          )}
        </nav>
      </dialog>
    </>
  );
}
