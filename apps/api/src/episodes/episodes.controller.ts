import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  createEpisodeSchema,
  updateEpisodeSchema,
  type CreateEpisodeInput,
  type UpdateEpisodeInput,
} from '@ebn/contracts';

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { EpisodesService } from './episodes.service';

@Controller('api/admin/episodes')
export class EpisodesController {
  constructor(private readonly episodes: EpisodesService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createEpisodeSchema)) dto: CreateEpisodeInput) {
    return this.episodes.create(dto);
  }

  @Get()
  list() {
    return this.episodes.list();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.episodes.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateEpisodeSchema)) dto: UpdateEpisodeInput,
  ) {
    return this.episodes.update(id, dto);
  }

  @Post(':id/audio')
  generateAudio(@Param('id', ParseIntPipe) id: number) {
    return this.episodes.generateAudio(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.episodes.remove(id);
  }
}
