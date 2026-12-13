import type { ScriptStory } from '@ebn/contracts';
import { z } from 'zod';

import type { ChatModel } from './chat-models';
import { requestJson } from './json-request';
import type { RunCost } from './run-cost';

export type TranslateRequest = { model: ChatModel; cost: RunCost; stories: ScriptStory[] };

const SYSTEM =
  'You translate a Brazilian Portuguese news script into Spanish, for the editor to read through.';

// Runs on the final stories, after the checks, so the Spanish matches what gets recorded.
export async function translateStories(request: TranslateRequest): Promise<ScriptStory[]> {
  const schema = z.object({
    stories: z
      .array(
        z.object({
          title: z.string().trim().min(1),
          sentences: z.array(z.string().trim().min(1)),
        }),
      )
      .length(request.stories.length)
      .superRefine((stories, context) => {
        // The admin reads each Spanish sentence next to its Portuguese one.
        stories.forEach((story, index) => {
          const expected = request.stories[index]?.sentences.length;
          if (story.sentences.length !== expected) {
            context.addIssue({
              code: 'custom',
              message: `Story ${index + 1} needs ${expected} sentences, not ${story.sentences.length}.`,
              path: [index, 'sentences'],
            });
          }
        });
      }),
  });

  const answer = await requestJson({
    model: request.model,
    step: 'Translating',
    cost: request.cost,
    system: SYSTEM,
    input: [
      'Translate each story into natural Spanish as spoken in Argentina and Paraguay (vos, not tú). Keep the same sentences, one for one, in the same order.',
      `<stories>\n${JSON.stringify(request.stories, null, 2)}\n</stories>`,
    ].join('\n\n'),
    example: { stories: [{ title: 'Título', sentences: ['Una frase simple.'] }] },
    schema,
  });
  return answer.stories;
}
