import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { HealthController } from './health.controller';
import type { HealthService } from './health.service';

function controllerWith(databaseReachable: boolean): HealthController {
  const health = {
    isDatabaseReachable: () => Promise.resolve(databaseReachable),
  } as HealthService;

  return new HealthController(health);
}

describe('HealthController', () => {
  describe('live', () => {
    it('reports ok while the database is up', () => {
      expect(controllerWith(true).live()).toEqual({ status: 'ok' });
    });

    it('still reports ok when the database is down', () => {
      // Restarting the process would not fix an unreachable database, so
      // liveness must not fail with it.
      expect(controllerWith(false).live()).toEqual({ status: 'ok' });
    });
  });

  describe('ready', () => {
    it('reports ok when the database is reachable', async () => {
      await expect(controllerWith(true).ready()).resolves.toEqual({
        status: 'ok',
        database: 'up',
      });
    });

    it('throws 503 when the database is unreachable', async () => {
      await expect(controllerWith(false).ready()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });
  });
});
