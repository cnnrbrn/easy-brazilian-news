import { useState } from 'react';

import { FAKE_SERVER_DELAY_MS, useTimers } from '../hooks/use-timers';
import { Link } from '../router';
import {
  openLogin,
  setSubscribed,
  showToast,
  SUBSCRIBED_MESSAGE,
  useAppState,
  useIsSubscribed,
} from '../state/store';
import { container, primaryButton, textLink } from './styles';

// Flow 5: logged in, one click subscribes. Logged out, log in first, then subscribed.
export function EmailBlock() {
  const userEmail = useAppState((current) => current.userEmail);
  const isSubscribed = useIsSubscribed();
  const [isSubscribing, setIsSubscribing] = useState(false);
  const timers = useTimers();

  function handleSubscribe() {
    if (userEmail === null) {
      openLogin('email');
      return;
    }
    setIsSubscribing(true);
    timers.after(FAKE_SERVER_DELAY_MS, () => {
      setSubscribed(true);
      setIsSubscribing(false);
      showToast(SUBSCRIBED_MESSAGE);
    });
  }

  return (
    <section className="border-t border-line">
      <div
        className={`${container} flex flex-col gap-3 py-10 md:flex-row md:items-center md:justify-between md:gap-8 md:py-12`}
      >
        {isSubscribed ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-[22px]/7 font-bold md:text-2xl/7.5">
              You get an email when a new episode is out
            </h2>
            <p className="text-base/5 text-muted">
              Change this in your{' '}
              <Link to="/account" className={textLink}>
                account
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <h2 className="text-[22px]/7 font-bold md:text-2xl/7.5">
                Get an email when a new episode is out
              </h2>
              <p className="text-base/5 text-muted">About two a week. Stop any time.</p>
            </div>
            <button
              type="button"
              onClick={handleSubscribe}
              disabled={isSubscribing}
              className={`${primaryButton} md:w-auto md:shrink-0`}
            >
              {isSubscribing ? 'Subscribing…' : 'Email me'}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
