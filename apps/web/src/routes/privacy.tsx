import { createFileRoute, Link } from '@tanstack/react-router';

import { TextPage, TextSection, textLinkClassName } from '../components/text-page';
import { pageHead } from '../lib/seo';

export const Route = createFileRoute('/privacy')({
  head: () =>
    pageHead({
      title: 'Privacy | Easy Brazilian News',
      path: '/privacy',
      description:
        'Easy Brazilian News has no ads. What signing in keeps, how visits are counted, what stays in your browser, and how the videos work.',
    }),
  component: PrivacyPage,
});

// The page promises it changes first, so update it before anything new is stored.
function PrivacyPage() {
  return (
    <TextPage
      title="Privacy"
      intro={
        <>
          <p className="mb-3 text-sm/sm text-muted">Last updated 1 January 2027</p>
          <p>
            Easy Brazilian News has no ads. You don&apos;t need an account to read or watch, and the
            site counts visits without knowing who you are. It only sets a cookie if you sign in.
          </p>
        </>
      }
    >
      <TextSection heading="If you sign in">
        <p>
          You sign in with a code sent to your email, through Resend, under{' '}
          <a href="https://resend.com/legal/privacy-policy" className={textLinkClassName}>
            Resend&apos;s privacy policy
          </a>
          . The site keeps your email address and the date you joined.
        </p>
        <p>
          A cookie keeps you signed in for up to a week after your last visit. With each sign-in,
          the site also keeps your IP address and the name of your browser.
        </p>
        <p>
          To stop people flooding an inbox with codes, the site counts sign-in requests from each IP
          address, and from each email address for an hour.
        </p>
        <p>
          You can delete your account on your{' '}
          <Link to="/account" className={textLinkClassName}>
            account page
          </Link>
          . That removes your email address and your sign-ins straight away.
        </p>
      </TextSection>

      <TextSection heading="Translations">
        <p>
          There&apos;s a daily limit on translations. To keep to it, the site counts how many you
          use each day, by your account if you&apos;re signed in, or by your IP address if
          you&apos;re not. Each day&apos;s counts are deleted when the next day&apos;s translations
          start.
        </p>
        <p>
          The translations come from DeepL. It gets the words from the transcript, and nothing about
          you.
        </p>
      </TextSection>

      <TextSection heading="What stays in your browser">
        <p>
          If you switch between light and dark mode, your choice is saved in your browser so the
          site remembers it. It never leaves your device.
        </p>
      </TextSection>

      <TextSection heading="Visit counts">
        <p>
          The site counts visits with Umami, which sets no cookies and doesn&apos;t store your IP
          address. It records which pages are read, the site you came from, and your country,
          browser and type of device, without building a profile of you. Umami runs it on their
          servers, under{' '}
          <a href="https://umami.is/privacy" className={textLinkClassName}>
            Umami&apos;s privacy policy
          </a>
          .
        </p>
      </TextSection>

      <TextSection heading="Videos">
        <p>
          Episodes play through YouTube, in its privacy-enhanced mode. Nothing loads from YouTube
          until you press Play. After that, YouTube sees your IP address and{' '}
          <a href="https://policies.google.com/privacy" className={textLinkClassName}>
            Google&apos;s privacy policy
          </a>{' '}
          applies.
        </p>
      </TextSection>

      <TextSection heading="Error reports">
        <p>
          If something breaks on the server, the site sends a report to Sentry, so it can be fixed.
          The report says what went wrong and which address on the site was asked for. It leaves out
          your IP address, your email address and your cookies. Sentry keeps it under{' '}
          <a href="https://sentry.io/privacy/" className={textLinkClassName}>
            Sentry&apos;s privacy policy
          </a>
          .
        </p>
      </TextSection>

      <TextSection heading="The server">
        <p>
          The site runs on a server in the United States, at Amazon Web Services. It doesn&apos;t
          keep logs of who visits.
        </p>
      </TextSection>

      <TextSection heading="Changes">
        <p>If what the site keeps changes, this page will be updated first.</p>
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
