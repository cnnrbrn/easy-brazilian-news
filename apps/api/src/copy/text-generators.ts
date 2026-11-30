import Anthropic from '@anthropic-ai/sdk';
import type { CopyProvider } from '@ebn/contracts';
import OpenAI from 'openai';

import type { Env } from '../config/env';
import { ClaudeTextGenerator } from './claude-text-generator';
import { DEEPSEEK_BASE_URL, DeepSeekTextGenerator } from './deepseek-text-generator';
import { OpenAiTextGenerator } from './openai-text-generator';
import type { TextGenerator } from './text-generator';

export type TextGenerators = Partial<Record<CopyProvider, TextGenerator>>;

/** One generator per provider whose API key is set. */
export function createTextGenerators(env: Env): TextGenerators {
  const generators: TextGenerators = {};

  if (env.ANTHROPIC_API_KEY) {
    generators.claude = new ClaudeTextGenerator(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }));
  }

  if (env.OPENAI_API_KEY) {
    generators.openai = new OpenAiTextGenerator(new OpenAI({ apiKey: env.OPENAI_API_KEY }));
  }

  if (env.DEEPSEEK_API_KEY) {
    generators.deepseek = new DeepSeekTextGenerator(
      new OpenAI({ apiKey: env.DEEPSEEK_API_KEY, baseURL: DEEPSEEK_BASE_URL }),
    );
  }

  return generators;
}
