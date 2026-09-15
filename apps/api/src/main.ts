import 'reflect-metadata';
// Loads .env into process.env before anything reads it. In production the
// variables come from the environment itself and this finds nothing to do.
import 'dotenv/config';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { ENV } from './config/config.module';
import type { Env } from './config/env';

async function bootstrap(): Promise<void> {
  // ConfigModule parses the environment while the app is being constructed,
  // so bad config throws here rather than on some later request.
  const app = await NestFactory.create(AppModule);
  const env = app.get<Env>(ENV);

  app.enableShutdownHooks();

  await app.listen(env.PORT);

  new Logger('Bootstrap').log(`Listening on port ${env.PORT}`);
}

void bootstrap();
