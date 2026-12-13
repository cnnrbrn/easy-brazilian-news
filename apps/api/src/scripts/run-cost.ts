import type { CostLine } from '@ebn/contracts';
import { z } from 'zod';

// Dollars per 1M tokens, from the providers' pricing pages on 2026-12-12.
type Price = { cachedInput: number; input: number; output: number };

// DeepSeek charges double in its peak hours. Off-peak is the base price.
const DEEPSEEK_OFF_PEAK: Record<string, Price> = {
  'deepseek-flash': { cachedInput: 0.003, input: 0.15, output: 0.6 },
  'deepseek-v4-pro': { cachedInput: 0.022, input: 0.66, output: 1.98 },
};

const GLM: Record<string, Price> = {
  'glm-5.3-flash': { cachedInput: 0.03, input: 0.15, output: 0.5 },
};

// Claude's cache writes cost 1.25 times the input price. Sonnet 5 is a refusal fallback.
const CLAUDE: Record<string, Price> = {
  'claude-sonnet-5-5': { cachedInput: 0.1, input: 2, output: 10 },
  'claude-sonnet-5': { cachedInput: 0.2, input: 2, output: 10 },
};
const CACHE_WRITE = 1.25;

const claudeUsageSchema = z.object({
  input_tokens: z.number(),
  output_tokens: z.number(),
  cache_read_input_tokens: z.number().nullish(),
  cache_creation_input_tokens: z.number().nullish(),
});

// DeepSeek and GLM both send this. DeepSeek's prompt_tokens is cache hits plus misses, like GLM's.
const usageSchema = z.object({
  prompt_tokens: z.number(),
  completion_tokens: z.number(),
  prompt_tokens_details: z.object({ cached_tokens: z.number() }).nullish(),
});

/**
 * DeepSeek's peak hours: 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday.
 * Chinese public holidays are off-peak too, which this ignores, so it can only overcount.
 */
export function isDeepSeekPeak(time: Date): boolean {
  const day = time.getUTCDay();
  if (day === 0 || day === 6) return false;
  const hour = time.getUTCHours();
  return (hour >= 1 && hour < 4) || (hour >= 6 && hour < 10);
}

function priceFor(model: string, sentAt: Date): Price {
  const glmPrice = GLM[model];
  if (glmPrice) return glmPrice;

  const offPeak = DEEPSEEK_OFF_PEAK[model];
  if (!offPeak) throw new Error(`No price for ${model}`);
  if (!isDeepSeekPeak(sentAt)) return offPeak;
  return {
    cachedInput: offPeak.cachedInput * 2,
    input: offPeak.input * 2,
    output: offPeak.output * 2,
  };
}

export function dollarsFor(model: string, usage: unknown, sentAt: Date): number {
  const claudePrice = CLAUDE[model];
  if (claudePrice) {
    // Claude's input_tokens leaves out the cached ones, unlike the others' prompt_tokens.
    const tokens = claudeUsageSchema.parse(usage);
    const claudeTotal =
      tokens.input_tokens * claudePrice.input +
      (tokens.cache_read_input_tokens ?? 0) * claudePrice.cachedInput +
      (tokens.cache_creation_input_tokens ?? 0) * claudePrice.input * CACHE_WRITE +
      tokens.output_tokens * claudePrice.output;
    return claudeTotal / 1_000_000;
  }

  const tokens = usageSchema.parse(usage);
  const cached = tokens.prompt_tokens_details?.cached_tokens ?? 0;
  const price = priceFor(model, sentAt);
  const total =
    cached * price.cachedInput +
    (tokens.prompt_tokens - cached) * price.input +
    tokens.completion_tokens * price.output;
  return total / 1_000_000;
}

// Adds up every request of one run, per step and model.
export class RunCost {
  private readonly lines: CostLine[] = [];

  add(step: string, model: string, usage: unknown, sentAt: Date): void {
    const dollars = dollarsFor(model, usage, sentAt);
    const line = this.lines.find((each) => each.step === step && each.model === model);
    if (line) {
      line.dollars += dollars;
    } else {
      this.lines.push({ step, model, dollars });
    }
  }

  summary(): { dollars: number; steps: CostLine[] } {
    const dollars = this.lines.reduce((sum, line) => sum + line.dollars, 0);
    return { dollars, steps: this.lines.map((line) => ({ ...line })) };
  }
}
