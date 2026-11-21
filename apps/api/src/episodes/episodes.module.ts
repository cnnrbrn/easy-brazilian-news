import { Module } from '@nestjs/common';

import { ElevenLabsClient } from '../audio/elevenlabs.client';
import { AuthModule } from '../auth/auth.module';
import { EpisodesController } from './episodes.controller';
import { EpisodesService } from './episodes.service';

@Module({
  // For AdminGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [EpisodesController],
  providers: [EpisodesService, ElevenLabsClient],
})
export class EpisodesModule {}
