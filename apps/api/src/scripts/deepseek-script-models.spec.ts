import type OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';

import { DeepSeekStoryWriter } from './deepseek-script-models';

function completion(message: Record<string, unknown>) {
  return { choices: [{ finish_reason: 'stop', message: { role: 'assistant', ...message } }] };
}

const realPage = { url: 'https://www.brasildefato.com.br/real', title: 'The real headline' };

describe('DeepSeekStoryWriter', () => {
  it('keeps only links the search returned, with their real titles', async () => {
    const create = vi
      .fn()
      // The research request (Flash): notes, plus the pages the search found.
      .mockResolvedValueOnce(
        completion({
          content: 'The notes.',
          server_tool_calls: [{ calls: [{ sources: [realPage] }] }],
        }),
      )
      // The writing request (Pro): one real link, under the site's name, and one made up.
      .mockResolvedValueOnce(
        completion({
          content: JSON.stringify({
            stories: [
              {
                title: 'Uma notícia',
                sentences: ['Uma frase.'],
                sources: [
                  { url: realPage.url, title: 'Brasil de Fato' },
                  { url: 'https://www.brasildefato.com.br/made-up', title: 'Brasil de Fato' },
                ],
              },
            ],
          }),
        }),
      );
    const client = { chat: { completions: { create } } } as unknown as OpenAI;

    const stories = await new DeepSeekStoryWriter(client).write({
      prompt: 'Write.',
      sites: ['brasildefato.com.br'],
      storyCount: 1,
      topics: '',
      examples: [],
    });

    expect(stories[0]?.sources).toEqual([realPage]);
  });
});
