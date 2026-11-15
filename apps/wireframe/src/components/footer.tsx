import { navigate, Link } from '../router';
import { openFeedback, resetPrototype, showToast } from '../state/store';
import { container } from './styles';

function handleReset() {
  resetPrototype();
  navigate('/');
  showToast('Prototype reset. Ready for the next test.');
}

export function Footer() {
  const linkClass = 'text-sm/4.5 text-muted';

  return (
    <footer className="border-t border-line">
      <div
        className={`${container} flex flex-col gap-3 pt-6 pb-8 md:flex-row-reverse md:items-center md:justify-between md:py-8`}
      >
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/how-it-works" className={linkClass}>
            How it works
          </Link>
          <Link to="/terms" className={linkClass}>
            Terms
          </Link>
          <Link to="/privacy" className={linkClass}>
            Privacy
          </Link>
          <button type="button" onClick={openFeedback} className={`${linkClass} underline`}>
            Send feedback
          </button>
        </nav>
        <div className="flex flex-col gap-1">
          <p className={linkClass}>© 2026 Easy Brazilian News</p>
          <p className="text-[13px]/4 text-faint">
            Wireframe prototype. The news is made up.{' '}
            <button type="button" onClick={handleReset} className="underline">
              Reset
            </button>
          </p>
        </div>
      </div>
    </footer>
  );
}
