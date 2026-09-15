import { Module } from '@nestjs/common';

import { ConfigModule } from './config/config.module';
import { DrizzleModule } from './db/drizzle.module';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';

@Module({
  imports: [ConfigModule, DrizzleModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class AppModule {}
