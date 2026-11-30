import type { ReactNode } from 'react';

// The layout for pages that are only text: How it works, Privacy and Terms.
export function TextPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="page-width pt-xl pb-3xl md:pt-14">
      <div className="flex flex-col gap-xl text-base/base lg:w-[744px]">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-2xl/2xl font-semibold tracking-tight md:text-3xl/3xl">
            {title}
          </h1>
          <div className="text-lg/[28px] text-muted max-md:text-base">{intro}</div>
        </div>
        {children}
      </div>
    </main>
  );
}

// A heading sits closer to its own text than to the section above.
export function TextSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-xl/xl font-semibold">{heading}</h2>
      {children}
    </section>
  );
}

export const textLinkClassName = 'text-link underline';
