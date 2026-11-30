import { Module } from '@nestjs/common';
import OpenAI from 'openai';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import type { ImageGenerator } from './image-generator';
import { OpenAiImageGenerator } from './openai-image-generator';
import { loadThumbnailExamples } from './thumbnail-examples';
import { ThumbnailsController } from './thumbnails.controller';
import { IMAGE_GENERATOR, ThumbnailsService } from './thumbnails.service';

@Module({
  // For AdminGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [ThumbnailsController],
  providers: [
    ThumbnailsService,
    {
      provide: IMAGE_GENERATOR,
      inject: [ENV],
      useFactory: (env: Env): ImageGenerator | null =>
        env.OPENAI_API_KEY
          ? new OpenAiImageGenerator(
              new OpenAI({ apiKey: env.OPENAI_API_KEY }),
              loadThumbnailExamples(),
            )
          : null,
    },
  ],
})
export class ThumbnailsModule {}
