import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  /**
   * Liveness: the process is up and serving. Deliberately checks no
   * dependencies — if this fails, restarting helps.
   */
  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /**
   * Readiness: safe to send traffic. Postgres gets checked here once it
   * exists; until then this is honest about checking nothing.
   */
  @Get('ready')
  ready(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
