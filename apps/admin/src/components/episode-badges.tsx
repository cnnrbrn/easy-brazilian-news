import { cn } from 'cn';

import { Badge } from '@/components/ui/badge';

const renderLabels: Record<string, { label: string; dot: string }> = {
  pending: { label: 'Not rendered', dot: 'bg-muted-foreground/40' },
  rendering: { label: 'Rendering', dot: 'bg-amber-500' },
  done: { label: 'Rendered', dot: 'bg-emerald-500' },
  failed: { label: 'Failed', dot: 'bg-destructive' },
};

export function RenderStatusBadge({ renderStatus }: { renderStatus: string }) {
  // An unknown status still shows, by its raw name.
  const { label, dot } = renderLabels[renderStatus] ?? {
    label: renderStatus,
    dot: 'bg-muted-foreground/40',
  };

  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className={cn('size-1.5 rounded-full', dot)} aria-hidden />
      {label}
    </Badge>
  );
}

export function PublishStatusBadge({ status }: { status: string }) {
  if (status === 'published') return <Badge>Published</Badge>;
  return <Badge variant="secondary">Draft</Badge>;
}
