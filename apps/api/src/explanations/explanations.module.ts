import { Module } from '@nestjs/common';
import OpenAI from 'openai';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { DEEPSEEK_BASE_URL, DeepSeekTextGenerator } from '../copy/deepseek-text-generator';
import type { TextGenerator } from '../copy/text-generator';
import { TranslationsModule } from '../translations/translations.module';
import { ExplanationsController } from './explanations.controller';
import { EXPLANATION_GENERATOR, ExplanationsService } from './explanations.service';

// The model that explains words is chosen here and nowhere else.
function createExplanationGenerator(env: Env): TextGenerator | null {
  if (!env.DEEPSEEK_API_KEY) return null;

  return new DeepSeekTextGenerator(
    new OpenAI({
      apiKey: env.DEEPSEEK_API_KEY,
      baseURL: DEEPSEEK_BASE_URL,
      // A reader is waiting, and the SDK's own timeout is 10 minutes.
      timeout: 15_000,
      maxRetries: 1,
    }),
  );
}

@Module({
  // For the reader's session and the daily limit.
  imports: [AuthModule, TranslationsModule],
  controllers: [ExplanationsController],
  providers: [
    ExplanationsService,
    { provide: EXPLANATION_GENERATOR, inject: [ENV], useFactory: createExplanationGenerator },
  ],
})
export class ExplanationsModule {}
