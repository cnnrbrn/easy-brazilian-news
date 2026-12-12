import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  writeCopySchema,
  writeYoutubeCopySchema,
  type WriteCopyInput,
  type WriteYoutubeCopyInput,
} from '@ebn/contracts';

import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { CopyService } from './copy.service';

@Controller('api/admin')
@UseGuards(AdminGuard)
export class CopyController {
  constructor(private readonly copy: CopyService) {}

  @Get('copy-providers')
  providers() {
    return this.copy.providers();
  }

  // 200, not 201: nothing is created or saved.
  @Post('episodes/:id/copy')
  @HttpCode(200)
  write(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(writeCopySchema)) dto: WriteCopyInput,
  ) {
    return this.copy.write(id, dto);
  }

  @Post('episodes/:id/youtube-copy')
  @HttpCode(200)
  writeYoutube(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(writeYoutubeCopySchema)) dto: WriteYoutubeCopyInput,
  ) {
    return this.copy.writeYoutube(id, dto);
  }
}
