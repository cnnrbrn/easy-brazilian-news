import type OpenAI from 'openai';
import { describe, expect, it, vi } from 'vitest';

import { GlmStoryWriter } from './glm-script-models';

function toolCall(name: string, args: unknown) {
  return {
    choices: [
      {
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          content: null,
          tool_calls: [
            { id: name, type: 'function', function: { name, arguments: JSON.stringify(args) } },
          ],
        },
      },
    ],
  };
}

const realPage = { url: 'https://www.brasildefato.com.br/real', title: 'The real headline' };

function storiesWithSources(sources: unknown[]) {
  return { stories: [{ title: 'Uma notícia', sentences: ['Uma frase.'], sources }] };
}

describe('GlmStoryWriter', () => {
  it('runs its searches and page reads, and keeps only links it really found', async () => {
    const create = vi
      .fn()
      .mockResolvedValueOnce(toolCall('search', { query: 'MST' }))
      .mockResolvedValueOnce(toolCall('read_page', { url: realPage.url }))
      // A wrong shape first, which goes back to GLM to fix.
      .mockResolvedValueOnce(toolCall('submit_stories', { stories: 'oops' }))
      .mockResolvedValueOnce(
        toolCall(
          'submit_stories',
          storiesWithSources([
            { url: realPage.url, title: 'Brasil de Fato' },
            { url: 'https://www.brasildefato.com.br/made-up', title: 'Brasil de Fato' },
          ]),
        ),
      );
    const post = vi.fn((path: string) =>
      Promise.resolve(
        path === '/web_search'
          ? { search_result: [{ title: 'Search title', link: realPage.url, content: 'A line.' }] }
          : { reader_result: { title: realPage.title, url: realPage.url, content: 'The page.' } },
      ),
    );
    const client = { chat: { completions: { create } }, post } as unknown as OpenAI;

    const stories = await new GlmStoryWriter(client).write({
      prompt: 'Write.',
      sites: ['brasildefato.com.br'],
      storyCount: 1,
      topics: '',
      examples: [],
    });

    expect(post).toHaveBeenCalledTimes(2);
    expect(create).toHaveBeenCalledTimes(4);
    expect(stories[0]?.sources).toEqual([realPage]);
  });
});
