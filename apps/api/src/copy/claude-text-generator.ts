import type Anthropic from '@anthropic-ai/sdk';

import type { Prompt, TextGenerator } from './text-generator';

export class ClaudeTextGenerator implements TextGenerator {
  constructor(private readonly client: Anthropic) {}

  async generate({ instructions, input }: Prompt): Promise<string> {
    const message = await this.client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system: instructions,
      messages: [{ role: 'user', content: input }],
      // Short copy needs little reasoning. Thinking can't be turned off on this model.
      output_config: { effort: 'low' },
      // If Claude declines, the API retries on another model within the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });

    // Anything else (a refusal, or running out of tokens) means the text is missing or cut off.
    if (message.stop_reason !== 'end_turn') {
      throw new Error(`Claude stopped early: ${message.stop_reason}`);
    }

    const texts: string[] = [];
    for (const block of message.content) {
      if (block.type === 'text') texts.push(block.text);
    }

    return texts.join('').trim();
  }
}
