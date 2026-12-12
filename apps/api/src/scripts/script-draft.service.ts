import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { DraftedScript, DraftScriptInput, ScriptSource } from '@ebn/contracts';
import { desc, eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { ScriptPromptsService } from '../script-prompts/script-prompts.service';
import { buildScript } from './build-script';
import {
  ModelError,
  SCRIPT_MODELS,
  type CheckedStories,
  type ScriptModels,
  type WrittenStory,
} from './script-models';

// Enough to show the style, without filling the context window.
const EXAMPLE_COUNT = 3;

// Several stories can use the same page.
function uniqueSources(stories: WrittenStory[]): ScriptSource[] {
  const byUrl = new Map<string, ScriptSource>();
  for (const source of stories.flatMap((story) => story.sources)) byUrl.set(source.url, source);
  return [...byUrl.values()];
}

@Injectable()
export class ScriptDraftService {
  private readonly logger = new Logger('ScriptDraft');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SCRIPT_MODELS) private readonly models: ScriptModels,
    private readonly prompts: ScriptPromptsService,
  ) {}

  // Writes, checks and builds the script. Saves nothing: it fills the Script field to read first.
  async draft(input: DraftScriptInput): Promise<DraftedScript> {
    const prompts = await this.prompts.get();
    if (!prompts.writerPrompt || !prompts.checkerPrompt) {
      throw new BadRequestException(
        'Save the writer and checker prompts on the Prompts page first.',
      );
    }
    // Without a list, web search would search every site.
    if (prompts.allowedSites.length === 0) {
      throw new BadRequestException('Add the sites on the Prompts page first.');
    }

    const writer = this.models.writers[input.writer];
    const checker = this.models.checkers[input.checker];
    if (!writer || !checker) {
      throw new BadRequestException('That model has no API key set on the server.');
    }

    const examples = await this.latestPublishedScripts();

    const written = await this.run('Writing the stories', () =>
      writer.write({
        prompt: prompts.writerPrompt,
        sites: prompts.allowedSites,
        storyCount: input.storyCount,
        topics: input.topics,
        examples,
      }),
    );
    // The intro says how many stories there are, so a wrong count can't be used.
    if (written.length !== input.storyCount) {
      throw new BadGatewayException(
        `The writer wrote ${written.length} stories, not ${input.storyCount}. Try again.`,
      );
    }

    // A failed check still sends the written stories back, marked unchecked: writing is the
    // slow, costly part, and the admin can check them by hand.
    let checked: CheckedStories;
    try {
      checked = await checker.check({
        prompt: prompts.checkerPrompt,
        stories: written,
        spanish: input.spanish,
      });
      if (checked.stories.length !== written.length) {
        throw new ModelError(
          `The checker sent back ${checked.stories.length} stories, not ${written.length}.`,
        );
      }
    } catch (error) {
      return {
        script: buildScript(written),
        sources: uniqueSources(written),
        changes: [],
        spanish: null,
        uncheckedReason:
          this.reasonFor('Checking the stories', error) ?? 'The log has the details.',
      };
    }

    return {
      script: buildScript(checked.stories),
      sources: uniqueSources(written),
      changes: checked.changes,
      spanish: checked.spanish,
      uncheckedReason: null,
    };
  }

  private async latestPublishedScripts(): Promise<string[]> {
    const rows = await this.db
      .select({ script: episodes.script })
      .from(episodes)
      .where(eq(episodes.status, 'published'))
      .orderBy(desc(episodes.date))
      .limit(EXAMPLE_COUNT);
    return rows.map((row) => row.script);
  }

  // The full error goes to the log. The admin sees the model's reason when there's one to act on.
  private reasonFor(step: string, error: unknown): string | null {
    this.logger.error(`${step} failed: ${error instanceof Error ? error.message : String(error)}`);
    return error instanceof ModelError ? error.message : null;
  }

  private async run<T>(step: string, call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      throw new BadGatewayException(
        `${step} failed. ${this.reasonFor(step, error) ?? 'Try again.'}`,
      );
    }
  }
}
