import { Controller, Get } from '@nestjs/common';

import { EpisodesService } from './episodes.service';

// No guard: the public site calls this without a login.
@Controller('api/episodes')
export class PublicEpisodesController {
  constructor(private readonly episodes: EpisodesService) {}

  @Get()
  list() {
    return this.episodes.listPublished();
  }
}
