import { Controller, Get, Param, Query } from '@nestjs/common';
import { publicEpisodesQuerySchema, type PublicEpisodesQuery } from '@ebn/contracts';

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { EpisodesService } from './episodes.service';

// No guard: the public site calls this without a login.
@Controller('api/episodes')
export class PublicEpisodesController {
  constructor(private readonly episodes: EpisodesService) {}

  @Get()
  list(@Query(new ZodValidationPipe(publicEpisodesQuerySchema)) query: PublicEpisodesQuery) {
    return this.episodes.listPublished(query.page);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.episodes.findPublished(slug);
  }
}
