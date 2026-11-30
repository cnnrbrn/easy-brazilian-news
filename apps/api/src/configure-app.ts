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

  // One proxy in front: Caddy, or the web server calling over Docker's network. Both set
  // X-Forwarded-For, so req.ip is the visitor's address, which the rate limits count by.
  app.set('trust proxy', 1);

  app.useBodyParser('json');
  app.useBodyParser('urlencoded', { extended: true });
  // Only the thumbnail upload sends image/png. 2 MB is YouTube's limit for a thumbnail.
  app.useBodyParser('raw', { type: 'image/png', limit: '2mb' });
}
