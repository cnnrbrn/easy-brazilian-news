import 'reflect-metadata';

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
