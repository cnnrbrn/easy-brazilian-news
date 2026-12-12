import { z } from 'zod';

import type { CheckedStories, CheckRequest, WriteRequest, WrittenStory } from './script-models';

// What the writer and the checker are asked, and the shape they answer in. Every model gets the same.

// JSON schemas, in the strict form: every property required, no extras.
const text = { type: 'string' } as const;

function object(properties: Record<string, unknown>) {
  return {
    type: 'object' as const,
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

function list(items: unknown) {
  return { type: 'array' as const, items };
}

export type JsonSchema = ReturnType<typeof object>;

const storyJson = object({ title: text, sentences: list(text) });
const sourceJson = object({ title: text, url: text });

// Checked again in code: the JSON schema can't say "not empty".
const storySchema = z.object({
  title: z.string().trim().min(1),
  sentences: z.array(z.string().trim().min(1)).min(1),
});
// Not .url(): a badly written link shouldn't throw the stories away. They're only shown.
const sourceSchema = z.object({ title: z.string(), url: z.string() });

function examplesBlock(examples: string[]) {
  return examples.map((script) => `<example>\n${script}\n</example>`).join('\n');
}

function sitesLine(sites: string[]) {
  return `Prefer these sites: ${sites.join(', ')}.`;
}

export const writeTask = {
  input(request: WriteRequest): string {
    const topics = request.topics
      ? `Use these topics or links. Check pasted facts and links too:\n${request.topics}`
      : 'Pick the stories yourself.';

    return [
      `Today is ${new Date().toISOString().slice(0, 10)}. Write ${request.storyCount} stories.`,
      topics,
      sitesLine(request.sites),
      `The latest published scripts, for the style, and so you don't repeat their stories:\n${examplesBlock(request.examples)}`,
    ].join('\n\n');
  },

  answer:
    'the finished stories, in order. Plain text: no "#" and no "--", the app adds those. Give the pages each story is based on.',

  json: object({
    stories: list(object({ title: text, sentences: list(text), sources: list(sourceJson) })),
  }),

  parse(answer: unknown): WrittenStory[] {
    const schema = z.object({
      stories: z.array(storySchema.extend({ sources: z.array(sourceSchema) })),
    });
    return schema.parse(answer).stories;
  },
};

export const checkTask = {
  input(request: CheckRequest): string {
    const stories = request.stories.map((story) => ({
      title: story.title,
      sentences: story.sentences,
    }));
    return [
      `Check the language of these ${request.stories.length} stories.`,
      `<stories>\n${JSON.stringify(stories, null, 2)}\n</stories>`,
      request.spanish ? 'Also give each final story in Spanish.' : '',
    ]
      .filter(Boolean)
      .join('\n\n');
  },

  answer:
    'the corrected stories, same number and order. Plain text: no "#" and no "--". List each change with its reason; an empty list if nothing changed.',

  // The Spanish field is only asked for when wanted.
  json(spanish: boolean): JsonSchema {
    const properties: Record<string, unknown> = {
      stories: list(storyJson),
      changes: list(object({ change: text, reason: text })),
    };
    if (spanish) properties.spanish = list(storyJson);
    return object(properties);
  },

  parse(answer: unknown): CheckedStories {
    const schema = z.object({
      stories: z.array(storySchema),
      changes: z.array(z.object({ change: z.string(), reason: z.string() })),
      spanish: z.array(storySchema).optional(),
    });
    const checked = schema.parse(answer);
    return { ...checked, spanish: checked.spanish ?? null };
  },
};
