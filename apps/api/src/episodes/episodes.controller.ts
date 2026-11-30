import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  createEpisodeSchema,
  lineBreaksSchema,
  updateEpisodeSchema,
  type CreateEpisodeInput,
  type LineBreaksInput,
  type UpdateEpisodeInput,
} from '@ebn/contracts';

import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { EpisodesService } from './episodes.service';

@Controller('api/admin/episodes')
@UseGuards(AdminGuard)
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

  // ?replace=true replaces existing audio. Without it, existing audio is a 409, so a double click
  // can't wipe anything.
  @Post(':id/audio')
  generateAudio(
    @Param('id', ParseIntPipe) id: number,
    @Query('replace', new ParseBoolPipe({ optional: true })) replace?: boolean,
  ) {
    return this.episodes.generateAudio(id, replace);
  }

  @Get(':id/audio')
  async audio(@Param('id', ParseIntPipe) id: number) {
    const mp3 = await this.episodes.findAudio(id);
    return new StreamableFile(mp3, { type: 'audio/mpeg' });
  }

  @Put(':id/line-breaks')
  setLineBreaks(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(lineBreaksSchema)) dto: LineBreaksInput,
  ) {
    return this.episodes.setLineBreaks(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.episodes.remove(id);
  }
}
