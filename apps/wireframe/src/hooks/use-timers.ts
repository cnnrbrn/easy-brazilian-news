import { useEffect, useRef } from 'react';

// Stands in for a server's response time.
export const FAKE_SERVER_DELAY_MS = 600;

// Timers cancelled when the component unmounts, so closing a dialog mid-wait can't finish a
// login behind the learner's back.
export function useTimers() {
  const timerIds = useRef<number[]>([]);

  useEffect(() => {
    const ids = timerIds.current;
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, []);

  return {
    after(ms: number, callback: () => void) {
      timerIds.current.push(window.setTimeout(callback, ms));
    },
  };
}
