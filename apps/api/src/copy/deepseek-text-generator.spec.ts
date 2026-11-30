import type OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';

import { DeepSeekTextGenerator } from './deepseek-text-generator';

function fakeClient(completion: object) {
  const create = vi.fn().mockResolvedValue(completion);
  const client = { chat: { completions: { create } } } as unknown as OpenAI;
  return { client, create };
}

const prompt = { instructions: 'Summarise it.', input: 'Choveu em São Paulo.' };

describe('DeepSeekTextGenerator', () => {
  it('sends the instructions and script, and returns the text', async () => {
    const { client, create } = fakeClient({
      choices: [
        {
          finish_reason: 'stop',
          message: { role: 'assistant', content: ' It rained in São Paulo. ' },
        },
      ],
    });

    await expect(new DeepSeekTextGenerator(client).generate(prompt)).resolves.toBe(
      'It rained in São Paulo.',
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [
          { role: 'system', content: 'Summarise it.' },
          { role: 'user', content: 'Choveu em São Paulo.' },
        ],
      }),
    );
  });

  it('throws when the reply is cut off, instead of returning it', async () => {
    const { client } = fakeClient({
      choices: [{ finish_reason: 'length', message: { role: 'assistant', content: 'It rained' } }],
    });

    await expect(new DeepSeekTextGenerator(client).generate(prompt)).rejects.toThrow(/length/);
  });
});
