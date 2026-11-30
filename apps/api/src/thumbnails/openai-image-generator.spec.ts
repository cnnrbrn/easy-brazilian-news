import type OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';

import { OpenAiImageGenerator } from './openai-image-generator';

function fakeClient(response: object) {
  const generate = vi.fn().mockResolvedValue(response);
  const client = { images: { generate } } as unknown as OpenAI;
  return { client, generate };
}

const pngA = Buffer.from('png a');
const pngB = Buffer.from('png b');

describe('OpenAiImageGenerator', () => {
  it('asks for thumbnails at YouTube size, and returns them as PNG bytes', async () => {
    const { client, generate } = fakeClient({
      data: [{ b64_json: pngA.toString('base64') }, { b64_json: pngB.toString('base64') }],
    });

    const thumbnails = await new OpenAiImageGenerator(client).generate({
      prompt: 'A thumbnail',
      count: 2,
    });

    expect(thumbnails).toEqual([pngA, pngB]);
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: 'A thumbnail', n: 2, size: '1280x720' }),
    );
  });

  it('throws when fewer images come back than were asked for', async () => {
    const { client } = fakeClient({ data: [{ b64_json: pngA.toString('base64') }] });

    await expect(
      new OpenAiImageGenerator(client).generate({ prompt: 'A thumbnail', count: 3 }),
    ).rejects.toThrow(/1 of 3/);
  });
});
