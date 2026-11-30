import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { CopyController } from './copy.controller';
import { CopyService, TEXT_GENERATORS } from './copy.service';
import { createTextGenerators, type TextGenerators } from './text-generators';

@Module({
  // For AdminGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [CopyController],
  providers: [
    CopyService,
    {
      provide: TEXT_GENERATORS,
      inject: [ENV],
      useFactory: (env: Env): TextGenerators => createTextGenerators(env),
    },
  ],
})
export class CopyModule {}
