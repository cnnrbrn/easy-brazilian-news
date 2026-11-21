import { Module } from '@nestjs/common';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { EMAIL_SENDER, type EmailSender } from '../email/email-sender';
import { EmailModule } from '../email/email.module';
import { createAuth, type Auth } from './auth';

export const AUTH = Symbol('AUTH');

@Module({
  imports: [EmailModule],
  providers: [
    {
      provide: AUTH,
      inject: [DRIZZLE, ENV, EMAIL_SENDER],
      useFactory: (db: Database, env: Env, emailSender: EmailSender): Auth =>
        createAuth(db, env, emailSender),
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
