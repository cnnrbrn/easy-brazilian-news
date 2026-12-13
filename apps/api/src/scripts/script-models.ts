import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

import type { Env } from '../config/env';
import { DEEPSEEK_BASE_URL } from '../copy/deepseek-text-generator';
import { type ChatModel, claudeModel, openAiModel } from './chat-models';

const GLM_BASE_URL = 'https://api.z.ai/api/paas/v4';

// Null when its key isn't set.
export type ScriptModels = {
  picker: ChatModel | null;
  writer: ChatModel | null;
  checker: ChatModel | null;
  translator: ChatModel | null;
  // The keys the missing models need, for the error message.
  missingKeys: string[];
};

export const SCRIPT_MODELS = Symbol('SCRIPT_MODELS');

export function createScriptModels(env: Env): ScriptModels {
  const deepseek = env.DEEPSEEK_API_KEY
    ? new OpenAI({ apiKey: env.DEEPSEEK_API_KEY, baseURL: DEEPSEEK_BASE_URL })
    : null;
  const glm = env.GLM_API_KEY
    ? new OpenAI({ apiKey: env.GLM_API_KEY, baseURL: GLM_BASE_URL })
    : null;
  const claude = env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }) : null;
  const useClaude = env.SCRIPT_MODELS === 'claude';

  // Picking only reads headlines, so the small model is enough.
  const picker = deepseek && openAiModel(deepseek, 'DeepSeek', 'deepseek-flash');
  const translator = glm && openAiModel(glm, 'GLM', 'glm-5.3-flash');
  // The checker is a different model family from the writer, so it doesn't share its blind
  // spots. Except with SCRIPT_MODELS=claude, a trial of Claude for both.
  const writer = useClaude
    ? claude && claudeModel(claude, 'claude-sonnet-5-5')
    : deepseek && openAiModel(deepseek, 'DeepSeek', 'deepseek-v4-pro');
  const checker = useClaude ? claude && claudeModel(claude, 'claude-sonnet-5-5') : translator;

  const missingKeys = [
    !deepseek && 'DEEPSEEK_API_KEY',
    !glm && 'GLM_API_KEY',
    useClaude && !claude && 'ANTHROPIC_API_KEY',
  ].filter((key): key is string => Boolean(key));
  return { picker, writer, checker, translator, missingKeys };
}
