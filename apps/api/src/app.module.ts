import { Module } from '@nestjs/common';
import { SentryModule } from '@sentry/nestjs/setup';

import { AdminCheckModule } from './auth/admin-check.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { CopyModule } from './copy/copy.module';
import { DrizzleModule } from './db/drizzle.module';
import { EpisodesModule } from './episodes/episodes.module';
import { ExplanationsModule } from './explanations/explanations.module';
import { FeedbackModule } from './feedback/feedback.module';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { PdfsModule } from './pdfs/pdfs.module';
import { RenderModule } from './render/render.module';
import { ScriptPromptsModule } from './script-prompts/script-prompts.module';
import { ScriptsModule } from './scripts/scripts.module';
import { ThumbnailsModule } from './thumbnails/thumbnails.module';
import { TranslationsModule } from './translations/translations.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule,
    DrizzleModule,
    AuthModule,
    AdminCheckModule,
    EpisodesModule,
    RenderModule,
    CopyModule,
    FeedbackModule,
    ThumbnailsModule,
    ScriptPromptsModule,
    ScriptsModule,
    PdfsModule,
    TranslationsModule,
    ExplanationsModule,
  ],
  controllers: [HealthController],
  providers: [HealthService],
})
export class AppModule {}
