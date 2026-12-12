import { APIError } from 'openai';
import type OpenAI from 'openai';
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessage,
  ChatCompletionMessageParam,
  ChatCompletionMessageToolCall,
  ChatCompletionTool,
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

export const GLM_BASE_URL = 'https://api.z.ai/api/paas/v4';
// A tenth of GLM-5.4's price. Every request resends every page read so far.
const MODEL = 'glm-5.3-flash';
// Every search or page read takes a request. More than this means it's stuck.
const MAX_REQUESTS = 40;
// Long pages are cut: a news article's facts are near the top, and each page is paid for again
// on every later request.
const PAGE_CHARACTERS = 6000;

const recencies = ['oneDay', 'oneWeek', 'oneMonth', 'oneYear', 'noLimit'] as const;

const searchArgsSchema = z.object({
  query: z.string().min(1),
  recency: z.enum(recencies).default('noLimit'),
});
const readArgsSchema = z.object({ url: z.string().min(1) });

// Z.ai's search and reader APIs.
const searchResponseSchema = z.object({
  search_result: z
    .array(
      z.object({
        title: z.string(),
        link: z.string(),
        content: z.string().nullish(),
        publish_date: z.string().nullish(),
      }),
    )
    .default([]),
});
const readerResponseSchema = z.object({
  reader_result: z.object({
    title: z.string().nullish(),
    url: z.string(),
    content: z.string().nullish(),
  }),
});

type GlmCall<T> = {
  system: string;
  input: string;
  // False: no search or page reading. The checker only checks the language.
  research: boolean;
  submit: { name: string; description: string; json: JsonSchema };
  parse(answer: unknown): T;
};

type Submitted<T> = {
  answer: T;
  // Every page a search returned or the model read.
  pages: ScriptSource[];
};

function tools(call: GlmCall<unknown>): ChatCompletionTool[] {
  const submit: ChatCompletionTool = {
    type: 'function',
    function: {
      name: call.submit.name,
      description: call.submit.description,
      parameters: call.submit.json,
    },
  };
  if (!call.research) return [submit];
  return [
    {
      type: 'function',
      function: {
        name: 'search',
        description:
          'Search the web. Returns the title, link, date and one line of text for each result. Read a page for its full text.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'A short search query.' },
            recency: {
              type: 'string',
              enum: recencies,
              description: 'How recent results must be.',
            },
          },
          required: ['query'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'read_page',
        description: 'Read the full text of a web page.',
        parameters: {
          type: 'object',
          properties: { url: { type: 'string' } },
          required: ['url'],
        },
      },
    },
    submit,
  ];
}

/**
 * GLM's built-in search runs once before writing and only sees a line of each page. So it gets
 * search and read_page as its own tools instead, and this loop runs them through Z.ai's search and
 * reader APIs until GLM submits.
 */
class GlmResearch<T> {
  private readonly pages = new Map<string, ScriptSource>();

  constructor(
    private readonly client: OpenAI,
    private readonly call: GlmCall<T>,
  ) {}

  async untilSubmitted(): Promise<Submitted<T>> {
    const messages: ChatCompletionMessageParam[] = [
      { role: 'system', content: this.call.system },
      {
        role: 'user',
        content: this.call.research
          ? `${this.call.input}\n\nSearch and read what you need, then call ${this.call.submit.name}.`
          : `${this.call.input}\n\nCall ${this.call.submit.name} with your result.`,
      },
    ];

    for (let request = 0; request < MAX_REQUESTS; request++) {
      // Z.ai's own field (thinking), which the OpenAI SDK's types don't know.
      const body = {
        model: MODEL,
        max_tokens: 32000,
        messages,
        tools: tools(this.call),
        thinking: { type: 'enabled' },
      } as unknown as ChatCompletionCreateParamsNonStreaming;
      const completion = await this.client.chat.completions.create(body);
      const choice = completion.choices[0];
      if (!choice) throw new ModelError('GLM sent no reply. Try again.');
      messages.push(assistantMessage(choice.message));

      if (choice.finish_reason === 'tool_calls') {
        for (const toolCall of choice.message.tool_calls ?? []) {
          if (toolCall.type !== 'function') continue;
          if (toolCall.function.name === this.call.submit.name) {
            const answer = this.parseSubmitted(toolCall);
            if (answer.ok) return { answer: answer.value, pages: [...this.pages.values()] };
            messages.push(toolResult(toolCall, answer.error));
            continue;
          }
          messages.push(toolResult(toolCall, await this.runTool(toolCall)));
        }
        continue;
      }

      // Finished in plain text instead of calling the tool.
      if (choice.finish_reason === 'stop') {
        messages.push({
          role: 'user',
          content: `Call ${this.call.submit.name} now with your result.`,
        });
        continue;
      }

      throw new ModelError(`GLM stopped early (${choice.finish_reason}). Try again.`);
    }

    throw new ModelError(`GLM didn't send a result after ${MAX_REQUESTS} requests. Try again.`);
  }

  // A wrong shape goes back to GLM to fix, instead of failing the whole run.
  private parseSubmitted(
    toolCall: ChatCompletionMessageToolCall & { type: 'function' },
  ): { ok: true; value: T } | { ok: false; error: string } {
    try {
      return { ok: true, value: this.call.parse(JSON.parse(toolCall.function.arguments)) };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        error: `That doesn't match the schema: ${reason}. Fix it and call again.`,
      };
    }
  }

  private async runTool(
    toolCall: ChatCompletionMessageToolCall & { type: 'function' },
  ): Promise<string> {
    try {
      const args: unknown = JSON.parse(toolCall.function.arguments);
      if (toolCall.function.name === 'search')
        return await this.search(searchArgsSchema.parse(args));
      if (toolCall.function.name === 'read_page')
        return await this.read(readArgsSchema.parse(args));
      return `There's no tool called ${toolCall.function.name}.`;
    } catch (error) {
      // A page that won't open, or bad arguments: GLM can try another.
      const reason = error instanceof Error ? error.message : String(error);
      return `That failed: ${reason}`;
    }
  }

  private async search(args: z.infer<typeof searchArgsSchema>): Promise<string> {
    const response = searchResponseSchema.parse(
      await this.client.post('/web_search', {
        body: {
          search_engine: 'search-prime',
          search_query: args.query,
          count: 10,
          search_recency_filter: args.recency,
        },
      }),
    );
    for (const result of response.search_result) {
      if (!this.pages.has(result.link)) {
        this.pages.set(result.link, { title: result.title, url: result.link });
      }
    }
    return JSON.stringify(response.search_result);
  }

  private async read(args: z.infer<typeof readArgsSchema>): Promise<string> {
    const { reader_result: page } = readerResponseSchema.parse(
      await this.client.post('/reader', {
        body: { url: args.url, return_format: 'text', retain_images: false },
      }),
    );
    // The page's own title beats the search result's.
    const title = page.title || this.pages.get(args.url)?.title || args.url;
    this.pages.set(args.url, { title, url: args.url });
    return `${title}\n\n${(page.content ?? '').slice(0, PAGE_CHARACTERS)}`;
  }
}

// Keeps GLM's reasoning, which it reads back between tool calls.
function assistantMessage(message: ChatCompletionMessage): ChatCompletionMessageParam {
  const reasoning = 'reasoning_content' in message ? message.reasoning_content : undefined;
  return {
    role: 'assistant',
    content: message.content,
    ...(message.tool_calls && { tool_calls: message.tool_calls }),
    ...(typeof reasoning === 'string' && { reasoning_content: reasoning }),
  } as ChatCompletionMessageParam;
}

function toolResult(
  toolCall: ChatCompletionMessageToolCall,
  content: string,
): ChatCompletionMessageParam {
  return { role: 'tool', tool_call_id: toolCall.id, content };
}

// The API's own message says what to fix: no balance, a bad key, too busy.
async function run<T>(client: OpenAI, call: GlmCall<T>): Promise<Submitted<T>> {
  try {
    return await new GlmResearch(client, call).untilSubmitted();
  } catch (error) {
    if (error instanceof APIError) {
      throw new ModelError(`GLM said: ${error.message}`, { cause: error });
    }
    throw error;
  }
}

export class GlmStoryWriter implements StoryWriter {
  constructor(private readonly client: OpenAI) {}

  async write(request: WriteRequest): Promise<WrittenStory[]> {
    const { answer: stories, pages } = await run(this.client, {
      system: request.prompt,
      input: writeTask.input(request),
      research: true,
      submit: {
        name: 'submit_stories',
        description: `Submit ${writeTask.answer}`,
        json: writeTask.json,
      },
      parse: (answer) => writeTask.parse(answer),
    });

    // Keeps only links the search or reader really returned, with the page's real title.
    const pagesByUrl = new Map(pages.map((page) => [page.url, page]));
    return stories.map((story) => ({
      ...story,
      sources: story.sources
        .map((source) => pagesByUrl.get(source.url))
        .filter((page) => page !== undefined),
    }));
  }
}

export class GlmStoryChecker implements StoryChecker {
  constructor(private readonly client: OpenAI) {}

  async check(request: CheckRequest): Promise<CheckedStories> {
    const { answer } = await run(this.client, {
      system: request.prompt,
      input: checkTask.input(request),
      research: false,
      submit: {
        name: 'submit_check',
        description: `Submit ${checkTask.answer}`,
        json: checkTask.json(request.spanish),
      },
      parse: (answer) => checkTask.parse(answer),
    });
    return answer;
  }
}
