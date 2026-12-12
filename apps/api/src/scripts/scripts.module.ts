import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import OpenAI from 'openai';

import { AuthModule } from '../auth/auth.module';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { ScriptPromptsModule } from '../script-prompts/script-prompts.module';
import { DEEPSEEK_BASE_URL } from '../copy/deepseek-text-generator';
import { ClaudeStoryChecker, ClaudeStoryWriter } from './claude-script-models';
import { DeepSeekStoryChecker, DeepSeekStoryWriter } from './deepseek-script-models';
import { GLM_BASE_URL, GlmStoryChecker, GlmStoryWriter } from './glm-script-models';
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

  if (env.DEEPSEEK_API_KEY) {
    const deepseek = new OpenAI({ apiKey: env.DEEPSEEK_API_KEY, baseURL: DEEPSEEK_BASE_URL });
    models.writers.deepseek = new DeepSeekStoryWriter(deepseek);
    models.checkers.deepseek = new DeepSeekStoryChecker(deepseek);
  }

  // Z.ai speaks OpenAI's API too.
  if (env.GLM_API_KEY) {
    const glm = new OpenAI({ apiKey: env.GLM_API_KEY, baseURL: GLM_BASE_URL });
    models.writers.glm = new GlmStoryWriter(glm);
    models.checkers.glm = new GlmStoryChecker(glm);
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
