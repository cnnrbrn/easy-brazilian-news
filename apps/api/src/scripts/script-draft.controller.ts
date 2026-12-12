import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { draftScriptSchema, type DraftScriptInput } from '@ebn/contracts';

import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ScriptDraftService } from './script-draft.service';

@Controller('api/admin/scripts')
@UseGuards(AdminGuard)
export class ScriptDraftController {
  constructor(private readonly scripts: ScriptDraftService) {}

  // 200, not 201: nothing is saved. Takes a minute or two: two calls, each searching the web.
  @Post('draft')
  @HttpCode(200)
  draft(@Body(new ZodValidationPipe(draftScriptSchema)) dto: DraftScriptInput) {
    return this.scripts.draft(dto);
  }
}
