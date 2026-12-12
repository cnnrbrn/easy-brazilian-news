import { APIError } from '@anthropic-ai/sdk';
import type Anthropic from '@anthropic-ai/sdk';
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';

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

// A paused search, or a reminder to submit, takes another request. More than this means it's stuck.
const MAX_REQUESTS = 6;

type SubmitTool = { name: string; description: string; input_schema: JsonSchema };

type ClaudeCall = {
  system: string;
  input: string;
  // Null: no web search. The checker only checks the language.
  sites: string[] | null;
  submit: SubmitTool;
};

function tools(call: ClaudeCall) {
  const submit = { ...call.submit, strict: true };
  if (!call.sites) return [submit];
  return [
    {
      type: 'web_search_20260318' as const,
      name: 'web_search' as const,
      allowed_domains: call.sites,
      max_uses: 20,
    },
    // Only fetches links already in the conversation: pasted ones, and search results.
    { type: 'web_fetch_20260318' as const, name: 'web_fetch' as const, max_uses: 10 },
    submit,
  ];
}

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
        tools: tools(call),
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

export class ClaudeStoryWriter implements StoryWriter {
  constructor(private readonly client: Anthropic) {}

  async write(request: WriteRequest): Promise<WrittenStory[]> {
    const submitted = await runUntilSubmitted(this.client, {
      system: request.prompt,
      input: writeTask.input(request),
      sites: request.sites,
      submit: {
        name: 'submit_stories',
        description: `Submit ${writeTask.answer}`,
        input_schema: writeTask.json,
      },
    });
    return writeTask.parse(submitted);
  }
}

export class ClaudeStoryChecker implements StoryChecker {
  constructor(private readonly client: Anthropic) {}

  async check(request: CheckRequest): Promise<CheckedStories> {
    const submitted = await runUntilSubmitted(this.client, {
      system: request.prompt,
      input: checkTask.input(request),
      sites: null,
      submit: {
        name: 'submit_check',
        description: `Submit ${checkTask.answer}`,
        input_schema: checkTask.json(request.spanish),
      },
    });
    return checkTask.parse(submitted);
  }
}
