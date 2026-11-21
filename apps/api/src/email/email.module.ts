import { Module } from '@nestjs/common';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { createEmailSender, EMAIL_SENDER, type EmailSender } from './email-sender';

@Module({
  providers: [
    {
      provide: EMAIL_SENDER,
      inject: [ENV],
      useFactory: (env: Env): EmailSender => createEmailSender(env),
    },
  ],
  exports: [EMAIL_SENDER],
})
export class EmailModule {}
