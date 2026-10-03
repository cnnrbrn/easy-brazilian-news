import type { EpisodeListItem } from '@ebn/contracts';
import { Link } from '@tanstack/react-router';
import { cn } from 'cn';
import { Check, Minus } from 'lucide-react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Dates are plain YYYY-MM-DD; formatting in UTC stops them shifting a day.
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

const renderLabels: Record<string, { label: string; dot: string }> = {
  pending: { label: 'Not rendered', dot: 'bg-muted-foreground/40' },
  rendering: { label: 'Rendering', dot: 'bg-amber-500' },
  done: { label: 'Rendered', dot: 'bg-emerald-500' },
  failed: { label: 'Failed', dot: 'bg-destructive' },
};

function DotBadge({ label, dot }: { label: string; dot: string }) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className={cn('size-1.5 rounded-full', dot)} aria-hidden />
      {label}
    </Badge>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="pl-4">Title</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Audio</TableHead>
            <TableHead>Render</TableHead>
            <TableHead className="pr-4">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function EpisodesTable({ episodes }: { episodes: EpisodeListItem[] }) {
  return (
    <Frame>
      {episodes.map((episode) => (
        // `relative` lets the title link's ::after cover the row, so the whole row is clickable.
        <TableRow key={episode.id} className="relative">
          <TableCell className="max-w-md truncate pl-4 font-medium">
            <Link
              to="/episodes/$id"
              params={{ id: episode.id }}
              className="after:absolute after:inset-0"
            >
              {episode.title}
            </Link>
          </TableCell>
          <TableCell className="text-muted-foreground tabular-nums">
            <time dateTime={episode.date}>{dateFormat.format(new Date(episode.date))}</time>
          </TableCell>
          <TableCell>
            {episode.hasAudio ? (
              <Check className="size-4 text-emerald-500" aria-label="Has audio" />
            ) : (
              <Minus className="size-4 text-muted-foreground/60" aria-label="No audio" />
            )}
          </TableCell>
          <TableCell>
            <DotBadge
              {...(renderLabels[episode.renderStatus] ?? {
                label: episode.renderStatus,
                dot: 'bg-muted-foreground/40',
              })}
            />
          </TableCell>
          <TableCell className="pr-4">
            {episode.status === 'published' ? (
              <Badge>Published</Badge>
            ) : (
              <Badge variant="secondary">Draft</Badge>
            )}
          </TableCell>
        </TableRow>
      ))}
    </Frame>
  );
}

export function EpisodesTableSkeleton() {
  return (
    <Frame>
      {Array.from({ length: 5 }, (_, index) => (
        <TableRow key={index}>
          <TableCell className="pl-4">
            <Skeleton className="h-4 w-64" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Skeleton className="size-4" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-5 w-24 rounded-full" />
          </TableCell>
          <TableCell className="pr-4">
            <Skeleton className="h-5 w-16 rounded-full" />
          </TableCell>
        </TableRow>
      ))}
    </Frame>
  );
}
