import { Module } from '@nestjs/common';

import { ElevenLabsClient } from '../audio/elevenlabs.client';
import { EpisodesController } from './episodes.controller';
import { EpisodesService } from './episodes.service';

@Module({
  controllers: [EpisodesController],
  providers: [EpisodesService, ElevenLabsClient],
})
export class EpisodesModule {}
