import { Module } from '@nestjs/common';

import { ElevenLabsClient } from '../audio/elevenlabs.client';
import { AuthModule } from '../auth/auth.module';
import { EpisodesController } from './episodes.controller';
import { EpisodesService } from './episodes.service';
import { PublicEpisodesController } from './public-episodes.controller';

@Module({
  // For AdminGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [EpisodesController, PublicEpisodesController],
  providers: [EpisodesService, ElevenLabsClient],
})
export class EpisodesModule {}
