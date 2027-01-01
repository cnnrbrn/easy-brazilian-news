import 'reflect-metadata';
// Loads .env into process.env before anything reads it. In production the
// variables come from the environment itself and this finds nothing to do.
import 'dotenv/config';
// Before Nest, or Sentry can't hook into it to catch errors.
import './instrument';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { ENV } from './config/config.module';
import type { Env } from './config/env';
import { configureApp } from './configure-app';

async function bootstrap(): Promise<void> {
  // ConfigModule parses the environment while the app is being constructed,
  // so bad config throws here rather than on some later request.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const env = app.get<Env>(ENV);

  configureApp(app);
  app.enableShutdownHooks();

  await app.listen(env.PORT);

  new Logger('Bootstrap').log(`Listening on port ${env.PORT}`);
}

void bootstrap();
