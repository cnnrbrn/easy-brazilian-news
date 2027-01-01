import { createFileRoute } from '@tanstack/react-router';

import { TextPage, TextSection } from '../components/text-page';
import { pageHead } from '../lib/seo';

export const Route = createFileRoute('/how-it-works')({
  head: () =>
    pageHead({
      title: 'How it works | Easy Brazilian News',
      path: '/how-it-works',
      description:
        'Real news from Brazil, read slowly in clear Portuguese, with an English summary and the full transcript.',
    }),
  component: HowItWorksPage,
});

function HowItWorksPage() {
  return (
    <TextPage
      title="How it works"
      intro={
        <p>
          Real news from Brazil, read slowly in clear Portuguese. A few minutes, a few stories, all
          happening now.
        </p>
      }
    >
      <TextSection heading="Why slow news">
        <p>
          Native-speed news is too fast to learn from, and textbook dialogues aren&apos;t what
          Brazilians are talking about. Slow news sits in between: real topics and real vocabulary,
          at a pace you can follow. And you come away with something to talk about.
        </p>
      </TextSection>

      <TextSection heading="What's in each episode">
        <ul className="flex list-disc flex-col gap-sm pl-lg">
          <li>A few short stories from Brazil</li>
          <li>A video that highlights each word as it&apos;s spoken</li>
          <li>A summary in English, so you know what&apos;s coming</li>
          <li>The full transcript, to check anything you missed</li>
          <li>A translation and a short explanation of any word you click or tap</li>
        </ul>
      </TextSection>

      <TextSection heading="Is the voice real?">
        <p>No, it&apos;s an AI voice.</p>
      </TextSection>
    </TextPage>
  );
}
