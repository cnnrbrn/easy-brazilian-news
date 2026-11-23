import type {
  EpisodeDetail,
  EpisodeListItem,
  PublicEpisode,
  PublicEpisodeDetail,
} from '@ebn/contracts';
import { describe, expectTypeOf, it } from 'vitest';

import type { EpisodesService } from './episodes.service';

// What JSON.stringify turns a row into: Dates become strings.
type Json<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K];
};

// toEqualTypeOf treats `A & B` as unequal to the same fields written flat.
type Flat<T> = { [K in keyof T]: T[K] };

// Checked by tsc in `pnpm typecheck`, not at runtime: changing a query's columns
// without updating the contract breaks the build.
describe('episodes contract', () => {
  it('list rows match EpisodeListItem', () => {
    type Row = Awaited<ReturnType<EpisodesService['list']>>[number];
    expectTypeOf<Json<Row>>().toEqualTypeOf<EpisodeListItem>();
  });

  it('detail rows match EpisodeDetail', () => {
    type Row = Awaited<ReturnType<EpisodesService['findOne']>>;
    expectTypeOf<Json<Row>>().toEqualTypeOf<Flat<EpisodeDetail>>();
  });

  it('public rows match PublicEpisode', () => {
    type Row = Awaited<ReturnType<EpisodesService['listPublished']>>['episodes'][number];
    expectTypeOf<Json<Row>>().toEqualTypeOf<PublicEpisode>();
  });

  it('a public episode matches PublicEpisodeDetail', () => {
    type Row = Awaited<ReturnType<EpisodesService['findPublished']>>;
    expectTypeOf<Json<Row>>().toEqualTypeOf<Flat<PublicEpisodeDetail>>();
  });
});
