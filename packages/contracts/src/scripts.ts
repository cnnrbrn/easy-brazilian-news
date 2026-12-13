import { z } from 'zod';

export const draftScriptSchema = z
  .object({
    storyCount: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    // Optional topics or links. Empty lets the model pick from the sites' feeds.
    topics: z.string().trim().max(5000),
    // Spanish versions of the final stories, for reading them through. Never saved.
    spanish: z.boolean(),
  })
  .strict();

export type DraftScriptInput = z.infer<typeof draftScriptSchema>;

// Plain text: the API adds the "# " titles and the "--" pauses.
export type ScriptStory = { title: string; sentences: string[] };

export type ScriptSource = { title: string; url: string };

export type DraftedSentence = {
  text: string;
  // The writer's version when the checker changed it, otherwise null.
  writtenText: string | null;
  // Copied from the article to back the sentence: by the checker, or the writer when unchecked.
  quote: string;
  source: ScriptSource;
  // What to look at before using the sentence. Empty when the checks passed.
  flags: string[];
};

export type DraftedStory = { title: string; sentences: DraftedSentence[] };

export type CostLine = { step: string; model: string; dollars: number };

export type DraftedScript = {
  // Ready for the Script field, markup included.
  script: string;
  stories: DraftedStory[];
  sources: ScriptSource[];
  // Null unless asked for.
  spanish: ScriptStory[] | null;
  // Worked out from each reply's token counts and the price table.
  cost: { dollars: number; steps: CostLine[] };
  // Why checking failed, so the text is the writer's, unchecked. Null when it was checked.
  uncheckedReason: string | null;
  // Saved sites with no RSS feed found, so they weren't read.
  sitesWithoutFeed: string[];
};
