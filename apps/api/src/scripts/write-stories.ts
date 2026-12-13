import type { ChatModel } from './chat-models';
import { z } from 'zod';

import { requestJson } from './json-request';
import type { RunCost } from './run-cost';

export type SourceArticle = { id: string; title: string; url: string; text: string };

export type WrittenSentence = { text: string; article: string; quote: string };
export type WrittenStory = { title: string; sentences: WrittenSentence[] };

export type WriteRequest = {
  model: ChatModel;
  cost: RunCost;
  prompt: string;
  // One list of articles per story, in episode order.
  stories: SourceArticle[][];
  // The latest published scripts, for the style.
  examples: string[];
};

// The scripts are heard, so numbers are rounded and in words. Code reads them back to check.
export const NUMBER_STYLE =
  'Write numbers in words, rounded to one that\'s easy to hear: 1.720 is "mais de mil e quinhentos", 9,3% is "nove por cento". "Mais de" must be below the real number and "quase" above it.';

export function articleBlock(article: SourceArticle): string {
  return `<article id="${article.id}" title="${article.title}">\n${article.text}\n</article>`;
}

function inputFor(request: WriteRequest): string {
  const stories = request.stories
    .map(
      (articles, index) =>
        `<story number="${index + 1}">\n${articles.map(articleBlock).join('\n')}\n</story>`,
    )
    .join('\n\n');
  const examples = request.examples.map((script) => `<example>\n${script}\n</example>`).join('\n');

  return [
    `Today is ${new Date().toISOString().slice(0, 10)}. Write ${request.stories.length} stories, one for each <story> below, in the same order.`,
    "Use only facts from that story's articles. For every sentence, give the id of the article it comes from and a quote copied word for word from that article, in the article's own language, that backs the sentence. Keep each quote to the words that hold the fact.",
    `Numbers: ${NUMBER_STYLE}`,
    'Plain text: no "#" and no "--", the app adds those.',
    `The latest published scripts, for the style:\n${examples}`,
    stories,
  ].join('\n\n');
}

// "--" is the script's pause marker, and "#" its title marker.
const plainText = z
  .string()
  .trim()
  .min(1)
  .refine(
    (text) => !text.includes('--') && !text.startsWith('#'),
    'No "--" or "#": the app adds those.',
  );

export async function writeStories(request: WriteRequest): Promise<WrittenStory[]> {
  const schema = z.object({
    stories: z
      .array(
        z.object({
          title: plainText,
          sentences: z
            .array(z.object({ text: plainText, article: z.string(), quote: z.string() }))
            .min(1),
        }),
      )
      .length(request.stories.length)
      .superRefine((stories, context) => {
        // Each sentence must point at one of its own story's articles.
        stories.forEach((story, storyIndex) => {
          const ids = new Set(request.stories[storyIndex]?.map((article) => article.id));
          story.sentences.forEach((sentence, sentenceIndex) => {
            if (!ids.has(sentence.article)) {
              context.addIssue({
                code: 'custom',
                message: `"${sentence.article}" isn't one of story ${storyIndex + 1}'s articles: ${[...ids].join(', ')}.`,
                path: [storyIndex, 'sentences', sentenceIndex, 'article'],
              });
            }
          });
        });
      }),
  });

  const answer = await requestJson({
    model: request.model,
    step: 'Writing',
    cost: request.cost,
    system: request.prompt,
    input: inputFor(request),
    example: {
      stories: [
        {
          title: 'Story title',
          sentences: [
            { text: 'A simple sentence.', article: 'A1', quote: 'the words copied from A1' },
          ],
        },
      ],
    },
    schema,
  });
  return answer.stories;
}
