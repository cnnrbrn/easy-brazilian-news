import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import { ScriptPromptsModule } from '../script-prompts/script-prompts.module';
import { ScriptDraftController } from './script-draft.controller';
import { ScriptDraftService } from './script-draft.service';
import { createScriptModels, SCRIPT_MODELS } from './script-models';

@Module({
  // AuthModule for AdminGuard; ScriptPromptsModule for the saved prompts and sites.
  imports: [AuthModule, ScriptPromptsModule],
  controllers: [ScriptDraftController],
  providers: [
    ScriptDraftService,
    { provide: SCRIPT_MODELS, inject: [ENV], useFactory: createScriptModels },
  ],
})
export class ScriptsModule {}
