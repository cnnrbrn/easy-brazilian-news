import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: HomePage,
});

export function HomePage() {
  return (
    <main>
      <h1>Easy Brazilian News</h1>
    </main>
  );
}
