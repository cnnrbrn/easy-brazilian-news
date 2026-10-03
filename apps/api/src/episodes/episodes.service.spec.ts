import { ConflictException, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { episodes } from '../db/schema';
import { createTestDb } from '../test/db';
import { EpisodesService } from './episodes.service';

const { db, pool } = createTestDb();
const service = new EpisodesService(db);

const input = { date: '2026-09-18', title: 'Ação no Congresso', script: 'Olá.' };

beforeEach(async () => {
  await db.delete(episodes);
});

afterAll(async () => {
  await pool.end();
});

describe('EpisodesService', () => {
  describe('create', () => {
    it('stores the episode as a draft with a slug from the title', async () => {
      const episode = await service.create(input);

      expect(episode).toMatchObject({
        slug: 'acao-no-congresso',
        status: 'draft',
        hasAudio: false,
      });
    });

    it('409s on a second episode for the same date', async () => {
      await service.create(input);

      await expect(service.create({ ...input, title: 'Outra' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('list', () => {
    it('returns newest first', async () => {
      await service.create(input);
      await service.create({ ...input, date: '2026-09-19', title: 'Depois' });

      const dates = (await service.list()).map((episode) => episode.date);

      expect(dates).toEqual(['2026-09-19', '2026-09-18']);
    });
  });

  describe('findOne', () => {
    it('404s on a missing id', async () => {
      await expect(service.findOne(999)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('changes the given fields and keeps the slug', async () => {
      const { id } = await service.create(input);

      const updated = await service.update(id, { title: 'Novo título' });

      expect(updated).toMatchObject({ title: 'Novo título', slug: 'acao-no-congresso' });
    });

    it('allows a script edit before audio exists', async () => {
      const { id } = await service.create(input);

      await expect(service.update(id, { script: 'Tchau.' })).resolves.toMatchObject({
        script: 'Tchau.',
      });
    });

    it('409s on a script edit once audio exists', async () => {
      const { id } = await service.create(input);
      await db
        .update(episodes)
        .set({ audioData: Buffer.from('mp3') })
        .where(eq(episodes.id, id));

      await expect(service.update(id, { script: 'Tchau.' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('404s on a missing id', async () => {
      await expect(service.update(999, { title: 'x' })).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the episode', async () => {
      const { id } = await service.create(input);

      await service.remove(id);

      await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('404s on a missing id', async () => {
      await expect(service.remove(999)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
