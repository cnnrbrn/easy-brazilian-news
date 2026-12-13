import type { ChatModel } from './chat-models';
import { z } from 'zod';

import { requestJson } from './json-request';
import type { Article } from './news-feeds';
import type { RunCost } from './run-cost';

// Several articles on one event give the writer more facts to quote.
const MAX_ARTICLES_PER_STORY = 3;

export type PickRequest = {
  model: ChatModel;
  cost: RunCost;
  prompt: string;
  // The first pastedCount were pasted by the admin.
  articles: Article[];
  pastedCount: number;
  storyCount: number;
  topics: string;
  // Titles of the latest episodes' stories, not to repeat.
  recentTitles: string[];
};

function headline(article: Article, index: number): string {
  const date = article.published ? article.published.toISOString().slice(0, 10) : 'no date';
  return `[${index}] ${article.site}, ${date}: ${article.title}\n${article.summary}`;
}

function inputFor(request: PickRequest): string {
  const parts = [
    `Today is ${new Date().toISOString().slice(0, 10)}. Pick ${request.storyCount} stories for this week's episode from the articles below.`,
    `Each story is one news event. Give the numbers of 1 to ${MAX_ARTICLES_PER_STORY} articles about it, the most complete first. Pick news, not opinion columns, and a different event for each story.`,
    "Pick Brazilian news: events in Brazil, or a world event only when the article is about Brazil's part in it (the government's response, Brazilians affected, a deal with Brazil). Unless the editor's topics ask for something else.",
  ];
  if (request.pastedCount > 0) {
    parts.push(`Articles 0 to ${request.pastedCount - 1} were chosen by the editor: use them.`);
  }
  if (request.topics) {
    parts.push(
      `The editor asked for these topics. Pick articles about them where there are any:\n${request.topics}`,
    );
  }
  if (request.recentTitles.length > 0) {
    parts.push(
      `Recent episodes covered these. Don't repeat them:\n${request.recentTitles.join('\n')}`,
    );
  }
  parts.push(`<articles>\n${request.articles.map(headline).join('\n\n')}\n</articles>`);
  return parts.join('\n\n');
}

/** The article numbers for each story, in episode order. */
export async function pickStories(request: PickRequest): Promise<number[][]> {
  const articleNumber = z
    .number()
    .int()
    .min(0)
    .max(request.articles.length - 1);
  const schema = z.object({
    stories: z
      .array(z.object({ articles: z.array(articleNumber).min(1).max(MAX_ARTICLES_PER_STORY) }))
      .length(request.storyCount),
  });

  const answer = await requestJson({
    model: request.model,
    step: 'Picking',
    cost: request.cost,
    system: request.prompt,
    input: inputFor(request),
    example: { stories: [{ articles: [4, 17] }, { articles: [9] }] },
    schema,
  });
  return answer.stories.map((story) => story.articles);
}
