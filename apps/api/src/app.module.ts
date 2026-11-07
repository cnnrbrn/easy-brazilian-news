import { Module } from '@nestjs/common';

import { ConfigModule } from './config/config.module';
import { DrizzleModule } from './db/drizzle.module';
import { EpisodesModule } from './episodes/episodes.module';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { RenderModule } from './render/render.module';

@Module({
  imports: [ConfigModule, DrizzleModule, EpisodesModule, RenderModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class AppModule {}
