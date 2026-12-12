import { z } from 'zod';

// The models that can write or check the stories. The admin picks one for each.
export const scriptModels = ['claude', 'deepseek', 'glm'] as const;
export type ScriptModel = (typeof scriptModels)[number];

export const draftScriptSchema = z
  .object({
    storyCount: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    // Optional topics or links to write about. Empty lets the writer pick the stories.
    topics: z.string().trim().max(5000),
    // Spanish versions of the final stories, for reading them through. Never saved.
    spanish: z.boolean(),
    writer: z.enum(scriptModels),
    checker: z.enum(scriptModels),
  })
  .strict();

export type DraftScriptInput = z.infer<typeof draftScriptSchema>;

// Plain text: the API adds the "# " titles and the "--" pauses.
export type ScriptStory = { title: string; sentences: string[] };

export type ScriptSource = { title: string; url: string };

export type ScriptChange = { change: string; reason: string };

export type DraftedScript = {
  // Ready for the Script field, markup included.
  script: string;
  sources: ScriptSource[];
  // What the checker changed, and why.
  changes: ScriptChange[];
  // Null unless asked for.
  spanish: ScriptStory[] | null;
  // Why checking failed, so the script is the writer's, unchecked. Null when it was checked.
  uncheckedReason: string | null;
};
