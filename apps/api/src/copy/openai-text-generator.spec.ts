import type OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';

import { OpenAiTextGenerator } from './openai-text-generator';

function fakeClient(response: object) {
  const create = vi.fn().mockResolvedValue(response);
  const client = { responses: { create } } as unknown as OpenAI;
  return { client, create };
}

const prompt = { instructions: 'Summarise it.', input: 'Choveu em São Paulo.' };

describe('OpenAiTextGenerator', () => {
  it('sends the instructions and script, and returns the text', async () => {
    const { client, create } = fakeClient({
      status: 'completed',
      incomplete_details: null,
      output_text: ' It rained in São Paulo. ',
    });

    await expect(new OpenAiTextGenerator(client).generate(prompt)).resolves.toBe(
      'It rained in São Paulo.',
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ instructions: 'Summarise it.', input: 'Choveu em São Paulo.' }),
    );
  });

  it('throws when the response is incomplete, instead of returning cut-off text', async () => {
    const { client } = fakeClient({
      status: 'incomplete',
      incomplete_details: { reason: 'max_output_tokens' },
      output_text: 'It rained',
    });

    await expect(new OpenAiTextGenerator(client).generate(prompt)).rejects.toThrow(
      /max_output_tokens/,
    );
  });
});
