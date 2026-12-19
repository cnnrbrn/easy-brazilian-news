type PdfDownloadLinkProps = {
  slug: string;
  theme: 'light' | 'dark';
};

// The page renders one link per theme and CSS shows the one for the reader's theme, like the
// theme toggle: the server can't know the theme. A plain <a>, since the PDF is a server route.
export function PdfDownloadLink({ slug, theme }: PdfDownloadLinkProps) {
  const href = theme === 'dark' ? `/episodes/${slug}/pdf?theme=dark` : `/episodes/${slug}/pdf`;
  const showForTheme = theme === 'dark' ? 'hidden dark:flex' : 'flex dark:hidden';

  return (
    <a
      href={href}
      className={`${showForTheme} h-12 items-center justify-center gap-sm rounded-md border border-link text-[15px]/[20px] font-semibold text-link md:h-10 md:w-fit md:pr-md md:pl-[14px] lg:h-auto lg:gap-[6px] lg:border-0 lg:p-0 lg:font-medium lg:underline`}
    >
      <DownloadIcon />
      Download PDF
    </a>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12m-5-5 5 5 5-5M5 21h14" />
    </svg>
  );
}
