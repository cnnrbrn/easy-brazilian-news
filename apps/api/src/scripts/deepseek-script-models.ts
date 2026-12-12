import { Logger } from '@nestjs/common';
import { APIError } from 'openai';
import type OpenAI from 'openai';
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessage,
  ChatCompletionMessageParam,
} from 'openai/resources/chat/completions';
import type { ScriptSource } from '@ebn/contracts';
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
import { checkTask, writeTask, type JsonSchema } from './script-tasks';

// The only DeepSeek model with built-in search, so it does the research.
const RESEARCH_MODEL = 'deepseek-flash';
// Better Portuguese, but no search. It writes and checks from text it's given.
const WRITING_MODEL = 'deepseek-v4-pro';
const FORMAT_ATTEMPTS = 3;
const logger = new Logger('DeepSeek');

type DeepSeekCall = {
  system: string;
  input: string;
  // What to write out at the end, in words.
  answer: string;
  // What the research step writes out for the writing step, in words.
  notes: string;
  json: JsonSchema;
  // False sends the writing request again, e.g. when Pro writes no stories.
  usable: (answer: unknown) => boolean;
};

// Anything but "stop" (out of tokens, filtered) means the text is missing or cut off.
function finishedMessage(completion: ChatCompletion): ChatCompletionMessage {
  const choice = completion.choices[0];
  if (choice?.finish_reason !== 'stop') {
    throw new ModelError(
      `DeepSeek stopped early (${choice?.finish_reason ?? 'no reply'}). Try again.`,
    );
  }
  return choice.message;
}

// DeepSeek's own field: each search step, with the pages it returned.
const searchStepsSchema = z.array(
  z.object({
    calls: z.array(
      z.object({
        sources: z.array(z.object({ url: z.string(), title: z.string() })).default([]),
      }),
    ),
  }),
);

// The pages the search really returned. Links the model writes itself can be made up.
function pagesFound(message: ChatCompletionMessage): ScriptSource[] {
  const steps = 'server_tool_calls' in message ? message.server_tool_calls : [];
  const parsed = searchStepsSchema.safeParse(steps);
  if (!parsed.success) return [];
  return parsed.data.flatMap((step) =>
    step.calls.flatMap((call) =>
      call.sources.map((source) => ({ title: source.title, url: source.url })),
    ),
  );
}

type Researched = {
  answer: unknown;
  pages: ScriptSource[];
};

/**
 * DeepSeek's built-in search refuses JSON output and our own tools in the same request,
 * and only Flash has it. So Flash searches and writes notes in plain text, and Pro,
 * without search, writes the answer from those notes as JSON.
 */
async function researchThenWrite(client: OpenAI, call: DeepSeekCall): Promise<Researched> {
  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: call.system },
    {
      role: 'user',
      content: `${call.input}\n\nDon't write the stories yet. When you're done researching, write out ${call.notes}`,
    },
  ];

  // DeepSeek's own fields (the search tools, thinking), which the OpenAI SDK's types don't know.
  const researchBody = {
    model: RESEARCH_MODEL,
    max_tokens: 64000,
    messages,
    tools: [{ type: 'deepseek_web_search' }, { type: 'deepseek_read_url' }],
    thinking: { type: 'enabled' },
    reasoning_effort: 'high',
  } as unknown as ChatCompletionCreateParamsNonStreaming;
  const research = finishedMessage(await client.chat.completions.create(researchBody));
  const pages = pagesFound(research);
  const pageList = pages.map((page) => `- ${page.title}: ${page.url}`).join('\n');

  const writeBody = {
    model: WRITING_MODEL,
    max_tokens: 64000,
    messages: [
      ...messages,
      { role: 'assistant', content: research.content ?? '' },
      {
        role: 'user',
        content: `Now, from those notes only, write ${call.answer}\n\nAs JSON only, matching this JSON schema:\n${JSON.stringify(call.json)}\n\nFor sources, use only these pages from the search, with the URL exactly as written:\n${pageList}`,
      },
    ],
    response_format: { type: 'json_object' },
    thinking: { type: 'enabled' },
    reasoning_effort: 'high',
  } as unknown as ChatCompletionCreateParamsNonStreaming;

  return { answer: await requestJson(client, writeBody, call.usable), pages };
}

// JSON mode sometimes sends empty content (DeepSeek's docs warn of it), and Pro has sent
// an empty story list. A retry is cheap: it doesn't search again.
async function requestJson(
  client: OpenAI,
  body: ChatCompletionCreateParamsNonStreaming,
  usable: (answer: unknown) => boolean = () => true,
): Promise<unknown> {
  for (let attempt = 0; attempt < FORMAT_ATTEMPTS; attempt++) {
    const formatted = finishedMessage(await client.chat.completions.create(body));
    if (!formatted.content?.trim()) continue;
    const answer: unknown = JSON.parse(formatted.content);
    if (usable(answer)) return answer;
    logger.warn(`DeepSeek sent unusable JSON, asking again: ${formatted.content.slice(0, 500)}`);
  }
  throw new ModelError(`DeepSeek sent empty or unusable JSON ${FORMAT_ATTEMPTS} times. Try again.`);
}

// The checker only checks the language, so one request without search is enough.
async function answerWithoutSearch(
  client: OpenAI,
  call: Omit<DeepSeekCall, 'notes' | 'usable'>,
): Promise<unknown> {
  const body = {
    model: WRITING_MODEL,
    max_tokens: 64000,
    messages: [
      { role: 'system', content: call.system },
      {
        role: 'user',
        content: `${call.input}\n\nGive ${call.answer}\n\nAs JSON only, matching this JSON schema:\n${JSON.stringify(call.json)}`,
      },
    ],
    response_format: { type: 'json_object' },
    thinking: { type: 'enabled' },
    reasoning_effort: 'high',
  } as unknown as ChatCompletionCreateParamsNonStreaming;
  return requestJson(client, body);
}

// The API's own message says what to fix: no balance, a bad key, too busy.
async function run<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (error instanceof APIError) {
      throw new ModelError(`DeepSeek said: ${error.message}`, { cause: error });
    }
    throw error;
  }
}

function storyCountSchema(count: number) {
  return z.object({ stories: z.array(z.unknown()).length(count) });
}

const RESEARCH_NOTES =
  'notes for each story: the facts, names, numbers, dates and quotes to use, each with the URL of the page it came from.';

export class DeepSeekStoryWriter implements StoryWriter {
  constructor(private readonly client: OpenAI) {}

  async write(request: WriteRequest): Promise<WrittenStory[]> {
    const { answer, pages } = await run(() =>
      researchThenWrite(this.client, {
        system: request.prompt,
        input: writeTask.input(request),
        answer: writeTask.answer,
        notes: RESEARCH_NOTES,
        usable: (answer) => storyCountSchema(request.storyCount).safeParse(answer).success,
        json: writeTask.json,
      }),
    );

    // Keeps only links the search really returned, with the page's real title.
    const pagesByUrl = new Map(pages.map((page) => [page.url, page]));
    return writeTask.parse(answer).map((story) => ({
      ...story,
      sources: story.sources
        .map((source) => pagesByUrl.get(source.url))
        .filter((page) => page !== undefined),
    }));
  }
}

export class DeepSeekStoryChecker implements StoryChecker {
  constructor(private readonly client: OpenAI) {}

  async check(request: CheckRequest): Promise<CheckedStories> {
    const answer = await run(() =>
      answerWithoutSearch(this.client, {
        system: request.prompt,
        input: checkTask.input(request),
        answer: checkTask.answer,
        json: checkTask.json(request.spanish),
      }),
    );
    return checkTask.parse(answer);
  }
}
