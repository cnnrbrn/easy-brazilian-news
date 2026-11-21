import { Module } from '@nestjs/common';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { DRIZZLE, type Database } from '../db/drizzle.module';
import { createAuth, type Auth } from './auth';

export const AUTH = Symbol('AUTH');

@Module({
  providers: [
    {
      provide: AUTH,
      inject: [DRIZZLE, ENV],
      useFactory: (db: Database, env: Env): Auth => createAuth(db, env),
    },
  ],
  exports: [AUTH],
})
export class AuthModule {}
