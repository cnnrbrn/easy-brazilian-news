import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';

import { AUTH } from './auth/auth.module';
import type { Auth } from './auth/auth';

/**
 * Mounts Better Auth, then the body parsers. The app must be created with
 * `bodyParser: false`: Better Auth reads the request body itself, and if
 * Nest's parser runs first the body is already used up. Shared by main.ts and
 * the e2e tests so both run the same order.
 */
export function configureApp(app: NestExpressApplication): void {
  const auth = app.get<Auth>(AUTH);

  app.getHttpAdapter().getInstance().all('/api/auth/{*path}', toNodeHandler(auth));

  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });
}
