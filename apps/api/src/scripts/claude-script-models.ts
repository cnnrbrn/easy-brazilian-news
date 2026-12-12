import { APIError } from '@anthropic-ai/sdk';
import type Anthropic from '@anthropic-ai/sdk';
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { z } from 'zod';

import {
  ModelError,
  type CheckedStories,
  type CheckRequest,
  type StoryChecker,
  type StoryWriter,
  type WriteRequest,
  type WrittenStory,
} from './script-models';

// A paused search, or a reminder to submit, takes another request. More than this means it's stuck.
const MAX_REQUESTS = 6;

// JSON schemas for the submit tools. Strict tools need every property required and no extras.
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

const storyJson = object({ title: text, sentences: list(text) });
const sourceJson = object({ title: text, url: text });

// Checked again in code: the strict schema can't say "not empty".
const storySchema = z.object({
  title: z.string().trim().min(1),
  sentences: z.array(z.string().trim().min(1)).min(1),
});
// Not .url(): a badly written link shouldn't throw the stories away. They're only shown.
const sourceSchema = z.object({ title: z.string(), url: z.string() });

type SubmitTool = { name: string; description: string; input_schema: ReturnType<typeof object> };

type ClaudeCall = {
  system: string;
  input: string;
  sites: string[];
  submit: SubmitTool;
};

/**
 * Runs one call with web search until Claude calls the submit tool, and returns what it submitted.
 * Web search results come with citations, which a fixed JSON output format refuses, so the
 * result comes back as the input of a strict tool instead.
 */
async function requestUntilSubmitted(client: Anthropic, call: ClaudeCall): Promise<unknown> {
  const messages: BetaMessageParam[] = [{ role: 'user', content: call.input }];
  // Search filtering runs code in a container, which later requests must name.
  let container: string | undefined;

  for (let request = 0; request < MAX_REQUESTS; request++) {
    // Streamed: a long request without streaming can hit the SDK's timeout.
    const message = await client.beta.messages
      .stream({
        model: 'claude-opus-5-5',
        max_tokens: 64000,
        system: call.system,
        messages,
        tools: [
          {
            type: 'web_search_20260318',
            name: 'web_search',
            allowed_domains: call.sites,
            max_uses: 20,
          },
          // Only fetches links already in the conversation: pasted ones, and search results.
          { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 10 },
          { ...call.submit, strict: true },
        ],
        output_config: { effort: 'high' },
        ...(container && { container }),
        // If Claude declines, the API retries on another model within the same call.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      })
      .finalMessage();
    container = message.container?.id ?? container;

    if (message.stop_reason === 'tool_use') {
      const submitted = message.content.find(
        (block) => block.type === 'tool_use' && block.name === call.submit.name,
      );
      if (submitted?.type === 'tool_use') return submitted.input;
    }

    // A long search turn pauses; sending it back unchanged carries on.
    if (message.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: message.content });
      continue;
    }

    // Finished in plain text instead of calling the tool.
    if (message.stop_reason === 'end_turn') {
      messages.push({ role: 'assistant', content: message.content });
      messages.push({ role: 'user', content: `Call ${call.submit.name} now with your result.` });
      continue;
    }

    throw new ModelError(`Claude stopped early (${message.stop_reason}). Try again.`);
  }

  throw new ModelError(`Claude didn't send a result after ${MAX_REQUESTS} requests. Try again.`);
}

// The API's own message says what to fix: no credit, a bad key, too busy.
async function runUntilSubmitted(client: Anthropic, call: ClaudeCall): Promise<unknown> {
  try {
    return await requestUntilSubmitted(client, call);
  } catch (error) {
    if (error instanceof APIError) {
      const reason = error.apiMessage ?? error.message;
      const status = error.status ? ` (HTTP ${error.status})` : '';
      throw new ModelError(`Claude said: ${reason}${status}`, { cause: error });
    }
    throw error;
  }
}

function examplesBlock(examples: string[]) {
  return examples.map((script) => `<example>\n${script}\n</example>`).join('\n');
}

export class ClaudeStoryWriter implements StoryWriter {
  constructor(private readonly client: Anthropic) {}

  async write(request: WriteRequest): Promise<WrittenStory[]> {
    const topics = request.topics
      ? `Use these topics or links. Check pasted facts and links too:\n${request.topics}`
      : 'Pick the stories yourself.';

    const input = [
      `Today is ${new Date().toISOString().slice(0, 10)}. Write ${request.storyCount} stories.`,
      topics,
      `The latest published scripts, for the style, and so you don't repeat their stories:\n${examplesBlock(request.examples)}`,
    ].join('\n\n');

    const submitted = await runUntilSubmitted(this.client, {
      system: request.prompt,
      input,
      sites: request.sites,
      submit: {
        name: 'submit_stories',
        description:
          'Submit the finished stories, in order. Plain text: no "#" and no "--", the app adds those. Give the pages each story is based on.',
        input_schema: object({
          stories: list(object({ title: text, sentences: list(text), sources: list(sourceJson) })),
        }),
      },
    });

    const schema = z.object({
      stories: z.array(storySchema.extend({ sources: z.array(sourceSchema) })),
    });
    return schema.parse(submitted).stories;
  }
}

export class ClaudeStoryChecker implements StoryChecker {
  constructor(private readonly client: Anthropic) {}

  async check(request: CheckRequest): Promise<CheckedStories> {
    const input = [
      `Check these ${request.stories.length} stories. Find each fact again yourself.`,
      `<stories>\n${JSON.stringify(request.stories, null, 2)}\n</stories>`,
      request.spanish ? 'Also give each final story in Spanish.' : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    // The Spanish field is only asked for when wanted.
    const properties: Record<string, unknown> = {
      stories: list(storyJson),
      changes: list(object({ change: text, reason: text })),
    };
    if (request.spanish) properties.spanish = list(storyJson);

    const submitted = await runUntilSubmitted(this.client, {
      system: request.prompt,
      input,
      sites: request.sites,
      submit: {
        name: 'submit_check',
        description:
          'Submit the corrected stories, same number and order. Plain text: no "#" and no "--". List each change with its reason; an empty list if nothing changed.',
        input_schema: object(properties),
      },
    });

    const schema = z.object({
      stories: z.array(storySchema),
      changes: z.array(z.object({ change: z.string(), reason: z.string() })),
      spanish: z.array(storySchema).optional(),
    });
    const checked = schema.parse(submitted);

    return { ...checked, spanish: checked.spanish ?? null };
  }
}
