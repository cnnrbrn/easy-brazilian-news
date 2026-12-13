import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';

import type { RunCost } from './run-cost';

// A failure the admin can act on, like "Insufficient balance", so its message is shown.
export class ModelError extends Error {}

export type Turn = { role: 'user' | 'assistant'; content: string };

// One model behind one API. The steps don't care which.
export type ChatModel = {
  provider: string;
  model: string;
  // The reply's text. Throws a ModelError when it was cut off, refused or failed.
  reply(system: string, turns: Turn[], cost: RunCost, step: string): Promise<string>;
};

// DeepSeek and Z.ai speak OpenAI's API.
export function openAiModel(client: OpenAI, provider: string, model: string): ChatModel {
  return {
    provider,
    model,
    async reply(system, turns, cost, step) {
      // Thinking and reasoning_effort are DeepSeek's and Z.ai's own fields, unknown to the SDK's types.
      const body = {
        model,
        max_tokens: 32000,
        messages: [{ role: 'system', content: system }, ...turns],
        response_format: { type: 'json_object' },
        thinking: { type: 'enabled' },
        reasoning_effort: 'high',
      } as unknown as ChatCompletionCreateParamsNonStreaming;

      const sentAt = new Date();
      let completion: OpenAI.ChatCompletion;
      try {
        completion = await client.chat.completions.create(body);
      } catch (error) {
        // The API's own message says what to fix: no balance, a bad key, too busy.
        if (error instanceof OpenAI.APIError) {
          throw new ModelError(`${provider} said: ${error.message}`, { cause: error });
        }
        throw error;
      }
      cost.add(step, model, completion.usage, sentAt);

      // Anything but "stop" (out of tokens, filtered) means the answer is missing or cut off.
      const choice = completion.choices[0];
      if (choice?.finish_reason !== 'stop') {
        throw new ModelError(
          `${provider} stopped early (${choice?.finish_reason ?? 'no reply'}). Try again.`,
        );
      }
      return choice.message.content ?? '';
    },
  };
}

export function claudeModel(client: Anthropic, model: string): ChatModel {
  return {
    provider: 'Claude',
    model,
    async reply(system, turns, cost, step) {
      const sentAt = new Date();
      let message: Anthropic.Beta.BetaMessage;
      try {
        // Streamed, so a long answer doesn't hit the HTTP timeout. A safety refusal is retried
        // on Anthropic's fallback model instead of failing the run.
        message = await client.beta.messages
          .stream({
            model,
            max_tokens: 64000,
            system,
            messages: turns,
            output_config: { effort: 'medium' },
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
          })
          .finalMessage();
      } catch (error) {
        if (error instanceof Anthropic.APIError) {
          throw new ModelError(`Claude said: ${error.message}`, { cause: error });
        }
        throw error;
      }
      // Priced as the model that answered, which is the fallback after a refusal.
      cost.add(step, message.model, message.usage, sentAt);

      if (message.stop_reason !== 'end_turn') {
        throw new ModelError(
          `Claude stopped early (${message.stop_reason ?? 'no reply'}). Try again.`,
        );
      }
      return message.content
        .flatMap((block) => (block.type === 'text' ? [block.text] : []))
        .join('');
    },
  };
}
