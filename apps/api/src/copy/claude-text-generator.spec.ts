import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';

import { ClaudeTextGenerator } from './claude-text-generator';

function fakeClient(message: object) {
  const create = vi.fn().mockResolvedValue(message);
  const client = { beta: { messages: { create } } } as unknown as Anthropic;
  return { client, create };
}

const prompt = { instructions: 'Summarise it.', input: 'Choveu em São Paulo.' };

describe('ClaudeTextGenerator', () => {
  it('returns only the text blocks, and falls back if Claude declines', async () => {
    const { client, create } = fakeClient({
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text: ' It rained in São Paulo. ' },
      ],
    });

    await expect(new ClaudeTextGenerator(client).generate(prompt)).resolves.toBe(
      'It rained in São Paulo.',
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        system: 'Summarise it.',
        messages: [{ role: 'user', content: 'Choveu em São Paulo.' }],
        fallbacks: 'default',
      }),
    );
  });

  it('throws when Claude stops before finishing, instead of returning cut-off text', async () => {
    const { client } = fakeClient({
      stop_reason: 'refusal',
      content: [{ type: 'text', text: 'It rained' }],
    });

    await expect(new ClaudeTextGenerator(client).generate(prompt)).rejects.toThrow(/refusal/);
  });
});
