import type { ScriptChange, ScriptModel, ScriptSource, ScriptStory } from '@ebn/contracts';

export type WrittenStory = ScriptStory & { sources: ScriptSource[] };

export type WriteRequest = {
  prompt: string;
  // Web search only searches these.
  sites: string[];
  storyCount: number;
  // Empty: the writer picks the stories.
  topics: string;
  // The latest published scripts: the style to follow, and stories not to repeat.
  examples: string[];
};

export type CheckRequest = {
  prompt: string;
  sites: string[];
  // Only the stories and their sources: the checker finds each fact again itself.
  stories: WrittenStory[];
  spanish: boolean;
};

export type CheckedStories = {
  stories: ScriptStory[];
  changes: ScriptChange[];
  spanish: ScriptStory[] | null;
};

export interface StoryWriter {
  write(request: WriteRequest): Promise<WrittenStory[]>;
}

export interface StoryChecker {
  check(request: CheckRequest): Promise<CheckedStories>;
}

// A model is missing when its API key isn't set.
export type ScriptModels = {
  writers: Partial<Record<ScriptModel, StoryWriter>>;
  checkers: Partial<Record<ScriptModel, StoryChecker>>;
};

export const SCRIPT_MODELS = Symbol('SCRIPT_MODELS');

// A failure the admin can act on, like "Your credit balance is too low", so its message is shown.
export class ModelError extends Error {}
