import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import type { Alignment } from './word-timings';

const responseSchema = z.object({
  audio_base64: z.string(),
  alignment: z.object({
    characters: z.array(z.string()),
    character_start_times_seconds: z.array(z.number()),
    character_end_times_seconds: z.array(z.number()),
  }),
});

export type Speech = { audio: Buffer; alignment: Alignment };

@Injectable()
export class ElevenLabsClient {
  constructor(@Inject(ENV) private readonly env: Env) {}

  async textToSpeech(text: string): Promise<Speech> {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${this.env.ELEVENLABS_VOICE_ID}/with-timestamps`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': this.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: this.env.ELEVENLABS_MODEL_ID,
          // All set here, so changing the voice's defaults in ElevenLabs can't change episodes.
          // Chosen by ear in ElevenLabs with Eric, the Brazilian narrator voice.
          voice_settings: {
            // Just under normal (1.0): Eric already speaks slowly. ElevenLabs allows 0.7 to 1.2.
            speed: 0.95,
            // The same delivery every episode, since learners compare episodes.
            stability: 1,
            similarity_boost: 0.85,
            style: 0,
          },
        }),
        // A full episode takes a while to generate, but a hung request must not hold the API forever.
        signal: AbortSignal.timeout(120_000),
      },
    );

    if (!res.ok) {
      throw new Error(`ElevenLabs returned ${res.status}: ${await res.text()}`);
    }

    const body = responseSchema.parse(await res.json());

    return { audio: Buffer.from(body.audio_base64, 'base64'), alignment: body.alignment };
  }
}
