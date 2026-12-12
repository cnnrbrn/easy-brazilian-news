import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { ScriptPromptsModule } from '../script-prompts/script-prompts.module';
import { ClaudeStoryChecker, ClaudeStoryWriter } from './claude-script-models';
import { ScriptDraftController } from './script-draft.controller';
import { ScriptDraftService } from './script-draft.service';
import { SCRIPT_MODELS, type ScriptModels } from './script-models';

function createScriptModels(env: Env): ScriptModels {
  const models: ScriptModels = { writers: {}, checkers: {} };

  if (env.ANTHROPIC_API_KEY) {
    const claude = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    models.writers.claude = new ClaudeStoryWriter(claude);
    models.checkers.claude = new ClaudeStoryChecker(claude);
  }

  return models;
}

@Module({
  // AuthModule for AdminGuard; ScriptPromptsModule for the saved prompts.
  imports: [AuthModule, ScriptPromptsModule],
  controllers: [ScriptDraftController],
  providers: [
    ScriptDraftService,
    { provide: SCRIPT_MODELS, inject: [ENV], useFactory: createScriptModels },
  ],
})
export class ScriptsModule {}
