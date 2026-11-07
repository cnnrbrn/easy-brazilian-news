import { Controller, Get, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';

import { RenderTokenGuard } from './render-token.guard';
import { RenderService } from './render.service';

// Called by the local render script, which has the token rather than an admin login.
@Controller('api/render/episodes')
@UseGuards(RenderTokenGuard)
export class RenderController {
  constructor(private readonly render: RenderService) {}

  @Get(':id')
  findEpisode(@Param('id', ParseIntPipe) id: number) {
    return this.render.findEpisode(id);
  }

  // Called by the script once the MP4 is written.
  @Post(':id/done')
  @HttpCode(204)
  markDone(@Param('id', ParseIntPipe) id: number) {
    return this.render.markDone(id);
  }
}
