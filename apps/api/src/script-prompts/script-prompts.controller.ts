import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { scriptPromptsSchema, type ScriptPromptsInput } from '@ebn/contracts';

import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ScriptPromptsService } from './script-prompts.service';

@Controller('api/admin/script-prompts')
@UseGuards(AdminGuard)
export class ScriptPromptsController {
  constructor(private readonly prompts: ScriptPromptsService) {}

  @Get()
  get() {
    return this.prompts.get();
  }

  // PUT: there's one set of prompts, and each save replaces all of it.
  @Put()
  save(@Body(new ZodValidationPipe(scriptPromptsSchema)) dto: ScriptPromptsInput) {
    return this.prompts.save(dto);
  }
}
