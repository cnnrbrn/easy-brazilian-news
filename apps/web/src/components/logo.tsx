import { Link } from '@tanstack/react-router';

// onClick lets the menu close itself when the logo takes the reader home.
export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-[10px] md:gap-3">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7 shrink-0 md:size-8">
        <path
          d="M8 4 H24 A5 5 0 0 1 29 9 V18 A5 5 0 0 1 24 23 H14 L6.5 28.5 L8.5 23 H8 A5 5 0 0 1 3 18 V9 A5 5 0 0 1 8 4 Z"
          fill="#10214A"
          strokeWidth="1.6"
          strokeLinejoin="round"
          // A light outline in dark mode, so the navy bubble shows on the navy page.
          className="dark:stroke-text"
        />
        <path d="M3 14.6 Q15 6.6 29 10.4 V13.8 Q15 10 3 18 Z" fill="#FFD23F" />
      </svg>
      <span className="font-brand text-[19px] leading-[22px] font-bold tracking-[0.01em] whitespace-nowrap uppercase md:text-[26px] md:leading-[28px]">
        Easy Brazilian News
      </span>
    </Link>
  );
}
