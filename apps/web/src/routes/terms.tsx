import { createFileRoute } from '@tanstack/react-router';

import { TextPage, TextSection, textLinkClassName } from '../components/text-page';
import { pageHead } from '../lib/seo';

export const Route = createFileRoute('/terms')({
  head: () =>
    pageHead({
      title: 'Terms | Easy Brazilian News',
      path: '/terms',
      description:
        'Easy Brazilian News is free for personal study. How you can use the episodes, and what the news stories are.',
    }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <TextPage
      title="Terms"
      intro={<p className="text-sm/sm text-muted">Last updated 30 November 2026</p>}
    >
      <TextSection heading="Using the site">
        <p>
          Easy Brazilian News is free for personal study. Share links to episodes as much as you
          like.
        </p>
      </TextSection>

      <TextSection heading="The content">
        <p>
          The videos, transcripts and summaries belong to Easy Brazilian News. Please don&apos;t
          republish them without asking.
        </p>
      </TextSection>

      <TextSection heading="The news">
        <p>
          Each story is a short, simplified retelling of real news. It&apos;s written for learning,
          so for anything that matters to you, check a full news report.
        </p>
      </TextSection>

      <TextSection heading="No guarantees">
        <p>The site is provided as it is. Episodes and features may change or be removed.</p>
      </TextSection>

      <TextSection heading="Questions">
        <p>
          Email{' '}
          <a href="mailto:hello@easybraziliannews.com" className={textLinkClassName}>
            hello@easybraziliannews.com
          </a>
          .
        </p>
      </TextSection>
    </TextPage>
  );
}
