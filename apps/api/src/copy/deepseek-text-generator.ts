import type OpenAI from 'openai';

import type { Prompt, TextGenerator } from './text-generator';

// DeepSeek speaks OpenAI's Chat Completions API, so it uses the OpenAI SDK with this address.
export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com';

export class DeepSeekTextGenerator implements TextGenerator {
  constructor(private readonly client: OpenAI) {}

  async generate({ instructions, input }: Prompt): Promise<string> {
    const completion = await this.client.chat.completions.create({
      // DeepSeek's latest general model.
      model: 'deepseek-flash',
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: input },
      ],
      // Short copy needs little reasoning. The reasoning comes back separately from the text.
      reasoning_effort: 'low',
    });

    const choice = completion.choices[0];

    // Anything else (out of tokens, filtered, interrupted) means the text is missing or cut off.
    if (choice?.finish_reason !== 'stop') {
      throw new Error(`DeepSeek stopped early: ${choice?.finish_reason ?? 'no reply'}`);
    }

    return (choice.message.content ?? '').trim();
  }
}
