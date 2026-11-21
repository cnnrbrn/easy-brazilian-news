import { createFileRoute, redirect } from '@tanstack/react-router';

// Episodes is the only section, so there's no dashboard to show here.
export const Route = createFileRoute('/_authed/')({
  beforeLoad: () => {
    throw redirect({ to: '/episodes' });
  },
});
