import type { ChatModel } from './chat-models';
import { z } from 'zod';

import { requestJson } from './json-request';
import type { RunCost } from './run-cost';
import { articleBlock, NUMBER_STYLE, type SourceArticle, type WrittenStory } from './write-stories';

const supports = ['full', 'partial', 'none'] as const;
export type Support = (typeof supports)[number];

export type CheckedSentence = {
  text: string;
  article: string;
  quote: string;
  support: Support;
  note: string;
};
export type CheckedStory = { title: string; sentences: CheckedSentence[] };

export type CheckRequest = {
  model: ChatModel;
  cost: RunCost;
  prompt: string;
  stories: WrittenStory[];
  // Each story's articles, in the same order as the stories.
  articles: SourceArticle[][];
};

function inputFor(request: CheckRequest): string {
  const stories = request.stories.map((story, index) => {
    const sentences = story.sentences.map((sentence) => ({
      text: sentence.text,
      article: sentence.article,
      quote: sentence.quote,
    }));
    const articles = (request.articles[index] ?? []).map(articleBlock).join('\n');
    return `<story number="${index + 1}">\n${articles}\n<draft>\n${JSON.stringify({ title: story.title, sentences }, null, 2)}\n</draft>\n</story>`;
  });
  return [
    `Check these ${request.stories.length} stories. Each <story> has its articles and a <draft>. For each sentence of the draft:`,
    '1. Compare it with the articles. If the articles don\'t say exactly this, rewrite it so it says only what they say. Watch for changed words that change the meaning, added words like "muitos", and wrong numbers, names and dates.',
    "   Don't make a number more exact, and don't add facts or numbers the draft didn't have. If the rounded or vague version is true, keep it.",
    '   A short explanation of a hard word, like "ou seja, ...", needs no backing.',
    '2. Fix the language. Keep it simple, like the draft.',
    "3. Give the id of the article that backs the final sentence and a quote copied word for word from it, in the article's own language. Keep the quote to the words that hold the fact, but include every number, year and date in the sentence.",
    `Numbers: ${NUMBER_STYLE} Code reads number words and allows rounding, so don't change a rounded number to digits.`,
    '4. Say how well that quote backs the final sentence: "full", "partial" or "none". When it isn\'t "full", say in a short note, in English, what\'s missing.',
    'Keep the same number of sentences in each story, in the same order. Plain text: no "#" and no "--".',
    stories.join('\n\n'),
  ].join('\n\n');
}

export async function checkStories(request: CheckRequest): Promise<CheckedStory[]> {
  const sentence = z.object({
    text: z.string().trim().min(1),
    article: z.string().trim(),
    quote: z.string().trim(),
    support: z.enum(supports),
    note: z.string(),
  });
  const schema = z.object({
    stories: z
      .array(z.object({ title: z.string().trim().min(1), sentences: z.array(sentence) }))
      .length(request.stories.length)
      .superRefine((stories, context) => {
        // Each checked sentence is matched to the written one by position.
        stories.forEach((story, index) => {
          const expected = request.stories[index]?.sentences.length;
          if (story.sentences.length !== expected) {
            context.addIssue({
              code: 'custom',
              message: `Story ${index + 1} needs ${expected} sentences, not ${story.sentences.length}.`,
              path: [index, 'sentences'],
            });
          }
          const ids = (request.articles[index] ?? []).map((article) => article.id);
          story.sentences.forEach((checked, sentenceIndex) => {
            if (!ids.includes(checked.article)) {
              context.addIssue({
                code: 'custom',
                message: `Story ${index + 1} only has articles ${ids.join(', ')}, not ${checked.article}.`,
                path: [index, 'sentences', sentenceIndex, 'article'],
              });
            }
          });
        });
      }),
  });

  const example = {
    stories: [
      {
        title: 'Story title',
        sentences: [
          {
            text: 'A simple sentence.',
            article: 'A1',
            quote: 'the words from the article',
            support: 'full',
            note: '',
          },
        ],
      },
    ],
  };

  const answer = await requestJson({
    model: request.model,
    step: 'Checking',
    cost: request.cost,
    system: request.prompt,
    input: inputFor(request),
    example,
    schema,
  });
  return answer.stories;
}
