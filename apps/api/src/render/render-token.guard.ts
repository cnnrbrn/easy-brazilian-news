import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';

@Injectable()
export class RenderTokenGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string } }>();
    const received = Buffer.from(request.headers.authorization ?? '');
    const expected = Buffer.from(`Bearer ${this.env.RENDER_TOKEN}`);

    // Not ===, which stops at the first wrong character, so response times would show how much
    // of a guess is right. timingSafeEqual throws on different lengths, hence the length check.
    const matches = received.length === expected.length && timingSafeEqual(received, expected);
    if (!matches) throw new UnauthorizedException();

    return true;
  }
}
