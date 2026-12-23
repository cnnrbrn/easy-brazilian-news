import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import alignment from '../audio/alignment.fixture.json';
import type { ElevenLabsClient } from '../audio/elevenlabs.client';
import { episodes } from '../db/schema';
import { createTestDb } from '../test/db';
import { EpisodesService } from './episodes.service';

const { db, pool } = createTestDb();
const textToSpeech = vi.fn();
const service = new EpisodesService(db, { textToSpeech } as unknown as ElevenLabsClient);

const input = { date: '2026-09-18', title: 'Ação no Congresso', script: 'Olá.' };

beforeEach(async () => {
  await db.delete(episodes);
  textToSpeech.mockReset().mockResolvedValue({ audio: Buffer.from('mp3'), alignment });
});

afterAll(async () => {
  await pool.end();
});

describe('EpisodesService', () => {
  describe('create', () => {
    it('stores the episode as a draft with no slug', async () => {
      const episode = await service.create(input);

      expect(episode).toMatchObject({
        slug: null,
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
    it('changes the given fields, and clears the slug when sent empty', async () => {
      const { id } = await service.create(input);

      await expect(
        service.update(id, { title: 'Novo título', slug: 'novo-titulo' }),
      ).resolves.toMatchObject({ title: 'Novo título', slug: 'novo-titulo' });
      await expect(service.update(id, { slug: '' })).resolves.toMatchObject({ slug: null });
    });

    it('cleans the summary when saving, keeps it when not sent, and clears it when empty', async () => {
      const { id } = await service.create({ ...input, summary: '<p>Oi<script>x()</script></p>' });

      await expect(service.update(id, { title: 'Novo' })).resolves.toMatchObject({
        summary: '<p>Oi</p>',
      });
      await expect(
        service.update(id, { summary: '<p onclick="x()">Olá</p>' }),
      ).resolves.toMatchObject({ summary: '<p>Olá</p>' });
      await expect(service.update(id, { summary: '' })).resolves.toMatchObject({ summary: null });
    });

    it('clears the meta description only when it is sent empty', async () => {
      const { id } = await service.create({ ...input, metaDescription: 'Oi' });

      await expect(service.update(id, { title: 'Novo' })).resolves.toMatchObject({
        metaDescription: 'Oi',
      });
      await expect(service.update(id, { metaDescription: '' })).resolves.toMatchObject({
        metaDescription: null,
      });
    });

    it('saves the YouTube title and description, and clears them when sent empty', async () => {
      const { id } = await service.create(input);

      await expect(
        service.update(id, {
          youtubeTitle: 'Slow Portuguese News: Rain',
          youtubeDescription: 'Oi',
        }),
      ).resolves.toMatchObject({
        youtubeTitle: 'Slow Portuguese News: Rain',
        youtubeDescription: 'Oi',
      });
      await expect(
        service.update(id, { youtubeTitle: '', youtubeDescription: '' }),
      ).resolves.toMatchObject({ youtubeTitle: null, youtubeDescription: null });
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

    it('400s on publishing without a YouTube URL', async () => {
      const { id } = await service.create(input);

      await expect(service.update(id, { status: 'published' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('400s on publishing without a slug', async () => {
      const { id } = await service.create(input);
      const youtubeUrl = 'https://www.youtube.com/watch?v=abc';

      await expect(service.update(id, { status: 'published', youtubeUrl })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('allows publishing with the YouTube URL and slug in the same request', async () => {
      const { id } = await service.create(input);
      const youtubeUrl = 'https://www.youtube.com/watch?v=abc';

      await expect(
        service.update(id, { status: 'published', youtubeUrl, slug: 'acao' }),
      ).resolves.toMatchObject({ status: 'published', youtubeUrl, slug: 'acao' });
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

  const flagged = (words: { lineBreak?: true }[] | null) =>
    words?.flatMap((word, index) => (word.lineBreak ? [index] : []));

  // The fixture's sentences end at "Olá." (0), "fácil." (8) and "você." (15). The last word gets none.
  const automaticBreaks = [0, 8, 15];

  describe('generateAudio', () => {
    it('saves the audio, duration and words, which locks the script', async () => {
      const { id } = await service.create(input);

      const episode = await service.generateAudio(id);

      expect(textToSpeech).toHaveBeenCalledWith('Olá.');
      expect(episode).toMatchObject({ hasAudio: true, audioDurationSecs: 13.096 });
      expect(episode.words?.[0]).toEqual({ text: 'Olá.', start: 0, end: 0.778, lineBreak: true });
      await expect(service.update(id, { script: 'Tchau.' })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('breaks the words into one sentence per screen', async () => {
      const { id } = await service.create(input);

      const episode = await service.generateAudio(id);

      expect(flagged(episode.words)).toEqual(automaticBreaks);
    });

    it('409s without calling ElevenLabs when audio already exists', async () => {
      const { id } = await service.create(input);
      await service.generateAudio(id);
      textToSpeech.mockClear();

      await expect(service.generateAudio(id)).rejects.toBeInstanceOf(ConflictException);
      expect(textToSpeech).not.toHaveBeenCalled();
    });

    it('replaces audio on a draft, but 409s on a published episode', async () => {
      const { id } = await service.create(input);
      await service.generateAudio(id);
      await service.setLineBreaks(id, { lineBreaks: [2] });

      const replaced = await service.generateAudio(id, true);
      expect(flagged(replaced.words)).toEqual(automaticBreaks);

      await service.update(id, {
        status: 'published',
        youtubeUrl: 'https://youtu.be/QltdFvHRTew',
        slug: 'acao',
      });
      await expect(service.generateAudio(id, true)).rejects.toBeInstanceOf(ConflictException);
    });

    it('502s and saves nothing when ElevenLabs fails', async () => {
      const { id } = await service.create(input);
      textToSpeech.mockRejectedValue(new Error('ElevenLabs returned 401'));

      await expect(service.generateAudio(id)).rejects.toBeInstanceOf(BadGatewayException);
      await expect(service.findOne(id)).resolves.toMatchObject({ hasAudio: false });
    });

    it('404s on a missing id', async () => {
      await expect(service.generateAudio(999)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('setLineBreaks', () => {
    it('flags exactly the given words, clearing earlier breaks', async () => {
      const { id } = await service.create(input);
      const { words } = await service.generateAudio(id);
      await service.setLineBreaks(id, { lineBreaks: [0, 2] });

      const episode = await service.setLineBreaks(id, { lineBreaks: [2, 5] });

      expect(flagged(episode.words)).toEqual([2, 5]);
      expect(episode.words?.[2]).toEqual({ ...words![2], lineBreak: true });
    });

    it('keeps the title flags', async () => {
      // The fixture's first word is "Olá.", so this makes it a title.
      const { id } = await service.create({ ...input, script: '# Olá.' });
      await service.generateAudio(id);

      const episode = await service.setLineBreaks(id, { lineBreaks: [2] });

      expect(episode.words?.[0]?.title).toBe(true);
    });

    it('409s before audio exists', async () => {
      const { id } = await service.create(input);

      await expect(service.setLineBreaks(id, { lineBreaks: [0] })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('400s and saves nothing on an index past the last word', async () => {
      const { id } = await service.create(input);
      const { words } = await service.generateAudio(id);

      await expect(
        service.setLineBreaks(id, { lineBreaks: [0, words!.length] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(flagged((await service.findOne(id)).words)).toEqual(automaticBreaks);
    });

    it('404s on a missing id', async () => {
      await expect(service.setLineBreaks(999, { lineBreaks: [] })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
