import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';

// One text is sent, so exactly one translation comes back.
const responseSchema = z.object({
  translations: z.tuple([z.object({ text: z.string() })]),
});

@Injectable()
export class DeepLClient {
  constructor(@Inject(ENV) private readonly env: Env) {}

  /** The English for one Portuguese word, as it's used in this sentence. */
  async translateWord(word: string, sentence: string): Promise<string> {
    const apiKey = this.env.DEEPL_API_KEY;
    if (!apiKey) throw new Error('DEEPL_API_KEY is not set');

    // DeepL ends free keys in ":fx", and they only work on the free address.
    const host = apiKey.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';

    const res = await fetch(`https://${host}/v2/translate`, {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: [word],
        // Not translated or billed. It tells DeepL which meaning of the word to use.
        context: sentence,
        source_lang: 'PT',
        target_lang: 'EN-GB',
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      throw new Error(`DeepL returned ${res.status}: ${await res.text()}`);
    }

    const body = responseSchema.parse(await res.json());
    return body.translations[0].text;
  }
}
