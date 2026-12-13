import { z } from 'zod';

import { type ChatModel, ModelError, type Turn } from './chat-models';
import type { RunCost } from './run-cost';

// A bad answer goes back to the model with the reason. Retries are cheap: no searching.
const ATTEMPTS = 3;

export type JsonCall<T> = {
  model: ChatModel;
  // For the cost breakdown.
  step: string;
  cost: RunCost;
  system: string;
  input: string;
  // An example answer, so the model sees the exact JSON shape.
  example: unknown;
  schema: z.ZodType<T>;
};

function parseAnswer<T>(
  content: string,
  schema: z.ZodType<T>,
): { ok: true; value: T } | { ok: false; reason: string } {
  // Claude has no JSON mode, so it may wrap the answer in a code fence.
  const jsonText = content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1);
  let json: unknown;
  try {
    json = JSON.parse(jsonText);
  } catch {
    return { ok: false, reason: "That isn't valid JSON." };
  }
  const parsed = schema.safeParse(json);
  if (parsed.success) return { ok: true, value: parsed.data };
  return { ok: false, reason: z.prettifyError(parsed.error) };
}

/** Asks for JSON, checks it against the schema, and sends any problem back to fix. */
export async function requestJson<T>(call: JsonCall<T>): Promise<T> {
  const turns: Turn[] = [
    {
      role: 'user',
      content: `${call.input}\n\nAnswer with JSON only, in exactly this shape:\n${JSON.stringify(call.example, null, 2)}`,
    },
  ];

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const content = await call.model.reply(call.system, turns, call.cost, call.step);
    const answer = parseAnswer(content, call.schema);
    if (answer.ok) return answer.value;

    turns.push({ role: 'assistant', content });
    turns.push({
      role: 'user',
      content: `That answer can't be used: ${answer.reason}\nSend the whole answer again, fixed, as JSON only.`,
    });
  }

  throw new ModelError(
    `${call.model.provider} sent unusable answers ${ATTEMPTS} times. Try again.`,
  );
}
