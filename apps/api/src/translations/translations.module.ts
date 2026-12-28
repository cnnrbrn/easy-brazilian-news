import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { DailyLimitService } from './daily-limit.service';
import { DeepLClient } from './deepl.client';
import { TranslationsController } from './translations.controller';
import { TranslationsService } from './translations.service';

@Module({
  // For the reader's session, which needs the auth instance.
  imports: [AuthModule],
  controllers: [TranslationsController],
  providers: [TranslationsService, DailyLimitService, DeepLClient],
  // Explanations have a daily limit too.
  exports: [DailyLimitService],
})
export class TranslationsModule {}
