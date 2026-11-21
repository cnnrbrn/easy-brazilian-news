import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingMessage } from 'node:http';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import type { Auth } from './auth';
import { AUTH } from './auth.module';

/**
 * Learners and the admin share one users table, so a session alone is not
 * enough: the user's email must also be on ADMIN_EMAILS (ADR 0004).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<IncomingMessage>();
    const session = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });

    if (!session) throw new UnauthorizedException();

    const isAdmin = this.env.ADMIN_EMAILS.includes(session.user.email.toLowerCase());
    if (!isAdmin) throw new ForbiddenException();

    return true;
  }
}
