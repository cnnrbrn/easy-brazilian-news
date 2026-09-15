import 'reflect-metadata';
// Loads .env into process.env before anything reads it. In production the
// variables come from the environment itself and this finds nothing to do.
import 'dotenv/config';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { loadEnv } from './config/env';

async function bootstrap(): Promise<void> {

  const env = loadEnv();

  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  await app.listen(env.PORT);

  new Logger('Bootstrap').log(`Listening on port ${env.PORT}`);
}

void bootstrap();
