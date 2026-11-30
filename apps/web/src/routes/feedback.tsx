import { sendFeedbackSchema, type SendFeedbackInput } from '@ebn/contracts';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { getRequestIP } from '@tanstack/react-start/server';
import { useActionState } from 'react';

import { TextPage } from '../components/text-page';
import { fetchFromApi } from '../lib/api';
import { pageHead } from '../lib/seo';

type SendResult = 'sent' | 'rate-limited';

const sendFeedback = createServerFn({ method: 'POST' })
  .validator((input: SendFeedbackInput) => sendFeedbackSchema.parse(input))
  .handler(async ({ data }): Promise<SendResult> => {
    // Caddy replaces any X-Forwarded-For a visitor sends, so this is their real address.
    // Passed on so the API's rate limit counts each visitor, not this server.
    const visitorIp = getRequestIP({ xForwardedFor: true });
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (visitorIp) headers['X-Forwarded-For'] = visitorIp;

    const res = await fetchFromApi('/api/feedback', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });

    if (res.status === 429) return 'rate-limited';
    if (!res.ok) throw new Error(`Feedback request failed with ${res.status}`);
    return 'sent';
  });

export const Route = createFileRoute('/feedback')({
  // ?from=/episodes/... from the footer link. Anything that isn't a short site path is dropped.
  validateSearch: (search): { from?: string } => {
    const from = search.from;
    if (typeof from === 'string' && from.startsWith('/') && from.length <= 500) return { from };
    return {};
  },
  head: () =>
    pageHead({
      title: 'Send feedback | Easy Brazilian News',
      path: '/feedback',
      description: "Tell Easy Brazilian News what works, what doesn't, or what you'd like to see.",
    }),
  component: FeedbackPage,
});

type FormState = {
  status: 'idle' | 'sent' | 'rate-limited' | 'failed';
  // Put back after a failure: React empties a form once its action finishes.
  message: string;
  email: string;
};

const initialState: FormState = { status: 'idle', message: '', email: '' };

async function submitFeedback(_previous: FormState, formData: FormData): Promise<FormState> {
  const message = String(formData.get('message') ?? '');
  const email = String(formData.get('email') ?? '');
  const website = String(formData.get('website') ?? '');
  const page = formData.get('page');

  try {
    const status = await sendFeedback({
      data: { message, email, website, page: typeof page === 'string' ? page : undefined },
    });
    return { status, message, email };
  } catch {
    return { status: 'failed', message, email };
  }
}

const labelClassName = 'font-medium';
const fieldClassName = 'rounded-md border border-field bg-bg px-3 py-2.5 text-base';

function FeedbackPage() {
  const { from } = Route.useSearch();
  const [state, formAction, isPending] = useActionState(submitFeedback, initialState);

  if (state.status === 'sent') {
    return (
      <TextPage title="Send feedback" intro={<p>Thanks, your message was sent.</p>}>
        {null}
      </TextPage>
    );
  }

  return (
    <TextPage
      title="Send feedback"
      intro={<p>Tell us what works, what doesn&apos;t, or what you&apos;d like to see.</p>}
    >
      <form action={formAction} className="flex flex-col gap-lg">
        <div className="flex flex-col gap-sm">
          <label htmlFor="message" className={labelClassName}>
            Message
          </label>
          <textarea
            id="message"
            name="message"
            required
            maxLength={2000}
            rows={6}
            defaultValue={state.message}
            className={fieldClassName}
          />
        </div>

        <div className="flex flex-col gap-sm">
          <label htmlFor="email" className={labelClassName}>
            Email (optional)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            aria-describedby="email-hint"
            defaultValue={state.email}
            className={fieldClassName}
          />
          <p id="email-hint" className="text-sm/sm text-muted">
            Only if you&apos;d like a reply.
          </p>
        </div>

        {from && <input type="hidden" name="page" value={from} />}

        {/* Honeypot: off screen and out of the tab order, so only bots fill it in. */}
        <div aria-hidden className="absolute -left-[9999px]">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        {state.status === 'rate-limited' && (
          <p role="alert" className="text-error">
            You&apos;ve sent several messages in a short time. Please try again in 10 minutes.
          </p>
        )}
        {state.status === 'failed' && (
          <p role="alert" className="text-error">
            Your message couldn&apos;t be sent. Please try again.
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="self-start rounded-md bg-text px-5 py-3 text-[15px] leading-[18px] font-semibold text-bg disabled:opacity-60"
        >
          {isPending ? 'Sending…' : 'Send feedback'}
        </button>
      </form>
    </TextPage>
  );
}
