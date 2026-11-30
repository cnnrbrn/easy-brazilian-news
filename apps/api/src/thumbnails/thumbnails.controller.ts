import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { generateThumbnailsSchema, type GenerateThumbnailsInput } from '@ebn/contracts';

import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ThumbnailsService } from './thumbnails.service';

@Controller('api/admin')
@UseGuards(AdminGuard)
export class ThumbnailsController {
  constructor(private readonly thumbnails: ThumbnailsService) {}

  // 200, not 201: nothing is created or saved.
  @Post('episodes/:id/thumbnails')
  @HttpCode(200)
  generate(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(generateThumbnailsSchema)) dto: GenerateThumbnailsInput,
  ) {
    return this.thumbnails.generate(id, dto);
  }

  // Raw PNG bytes, not JSON: base64 in JSON would be a third bigger and hit the JSON size limit.
  @Put('episodes/:id/thumbnail')
  @HttpCode(204)
  save(@Param('id', ParseIntPipe) id: number, @Body() png: unknown) {
    return this.thumbnails.save(id, png);
  }
}
