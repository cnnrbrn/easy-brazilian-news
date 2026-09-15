import {
  Controller,
  Get,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';

import { HealthService } from './health.service';

type HealthResponse = { status: 'ok'; database?: 'up' };

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /**
   * Liveness: the process is up and serving. Deliberately checks no
   * dependencies - if this fails, restarting helps. If it checked Postgres too
   * it would be the same probe as readiness, and a database blip would
   * restart every container.
   */
  @Get('live')
  live(): HealthResponse {
    return { status: 'ok' };
  }

  /**
   * Readiness: safe to send traffic. The deploy gate polls this after the new
   * containers start, so it must fail when Postgres is unreachable.
   */
  @Get('ready')
  async ready(): Promise<HealthResponse> {
    if (!(await this.health.isDatabaseReachable())) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      });
    }

    return { status: 'ok', database: 'up' };
  }
}
