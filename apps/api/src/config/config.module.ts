import { Global, Module } from '@nestjs/common';

import { loadEnv, type Env } from './env';

export const ENV = Symbol('ENV');

/**
 * Parses the environment once, at module construction, and hands it out as a
 * provider. Anything needing config injects ENV rather than reaching for
 * process.env, so tests can supply their own.
 */
@Global()
@Module({
  providers: [{ provide: ENV, useFactory: (): Env => loadEnv() }],
  exports: [ENV],
})
export class ConfigModule {}
