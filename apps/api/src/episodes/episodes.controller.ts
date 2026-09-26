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

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { createEpisodeSchema, type CreateEpisodeDto } from './dto/create-episode.dto';
import { updateEpisodeSchema, type UpdateEpisodeDto } from './dto/update-episode.dto';
import { EpisodesService } from './episodes.service';

@Controller('api/admin/episodes')
export class EpisodesController {
  constructor(private readonly episodes: EpisodesService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createEpisodeSchema)) dto: CreateEpisodeDto) {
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
    @Body(new ZodValidationPipe(updateEpisodeSchema)) dto: UpdateEpisodeDto,
  ) {
    return this.episodes.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.episodes.remove(id);
  }
}
