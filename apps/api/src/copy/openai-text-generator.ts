import type OpenAI from 'openai';

import type { Prompt, TextGenerator } from './text-generator';

export class OpenAiTextGenerator implements TextGenerator {
  constructor(private readonly client: OpenAI) {}

  async generate({ instructions, input }: Prompt): Promise<string> {
    const response = await this.client.responses.create({
      // OpenAI's recommended starting model for most API work.
      model: 'gpt-6.2-sol',
      instructions,
      input,
      // Short copy needs little reasoning.
      reasoning: { effort: 'low' },
    });

    // "incomplete" means it ran out of tokens or was filtered, so the text is missing or cut off.
    if (response.status !== 'completed') {
      throw new Error(
        `OpenAI stopped early: ${response.incomplete_details?.reason ?? response.status}`,
      );
    }

    return response.output_text.trim();
  }
}
