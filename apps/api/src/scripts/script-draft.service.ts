import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { DraftedScript, DraftScriptInput, ScriptStory } from '@ebn/contracts';
import * as Sentry from '@sentry/nestjs';
import { desc, eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodes } from '../db/schema';
import { ScriptPromptsService } from '../script-prompts/script-prompts.service';
import { fetchArticle } from './article-text';
import { buildScript } from './build-script';
import { checkStories, type CheckedStory } from './check-stories';
import { draftedStory, uniqueSources } from './drafted-stories';
import { ModelError } from './chat-models';
import { readFeeds, type Article } from './news-feeds';
import { pickStories } from './pick-stories';
import { RunCost } from './run-cost';
import { SCRIPT_MODELS, type ScriptModels } from './script-models';
import { translateStories } from './translate-stories';
import { writeStories, type SourceArticle } from './write-stories';

// Enough to show the style, without filling the context window.
const EXAMPLE_COUNT = 3;
// A news article's facts are near the top. Every character is paid for.
const ARTICLE_CHARACTERS = 8000;
const LINK = /https?:\/\/\S+/g;

// "# Title --" lines in a built script.
function titlesIn(script: string): string[] {
  return [...script.matchAll(/^# (.+?)(?: --)?$/gm)].map((match) => match[1] ?? '');
}

@Injectable()
export class ScriptDraftService {
  private readonly logger = new Logger('ScriptDraft');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(SCRIPT_MODELS) private readonly models: ScriptModels,
    private readonly prompts: ScriptPromptsService,
  ) {}

  // Reads the feeds, then picks, writes and checks the stories. Saves nothing: it fills the
  // Script field to read first.
  async draft(input: DraftScriptInput): Promise<DraftedScript> {
    const prompts = await this.prompts.get();
    if (!prompts.writerPrompt || !prompts.checkerPrompt) {
      throw new BadRequestException(
        'Save the writer and checker prompts on the Prompts page first.',
      );
    }
    if (prompts.allowedSites.length === 0) {
      throw new BadRequestException('Add the sites on the Prompts page first.');
    }
    const { picker, writer, checker, translator, missingKeys } = this.models;
    if (!picker || !writer || !checker || !translator) {
      throw new BadRequestException(`Set ${missingKeys.join(' and ')} on the server.`);
    }

    const cost = new RunCost();
    const links = input.topics.match(LINK) ?? [];
    const topics = input.topics.replace(LINK, '').trim();

    const [feeds, pasted, examples] = await Promise.all([
      readFeeds(prompts.allowedSites),
      Promise.all(links.map((url) => this.pastedArticle(url))),
      this.latestPublishedScripts(),
    ]);
    const candidates = [...pasted, ...feeds.articles];
    if (candidates.length === 0) {
      throw new BadGatewayException("The sites' feeds have no articles from the last 7 days.");
    }

    const picked = await this.run('Picking the stories', cost, () =>
      pickStories({
        model: picker,
        cost,
        prompt: prompts.writerPrompt,
        articles: candidates,
        pastedCount: pasted.length,
        storyCount: input.storyCount,
        topics,
        recentTitles: examples.flatMap(titlesIn),
      }),
    );
    const sourceStories = await this.sourceArticles(picked, candidates);

    const written = await this.run('Writing the stories', cost, () =>
      writeStories({
        model: writer,
        cost,
        prompt: prompts.writerPrompt,
        stories: sourceStories,
        examples,
      }),
    );

    // A failed check still sends the written stories back, marked unchecked: the admin can
    // check them by hand.
    let checked: CheckedStory[] | null = null;
    let uncheckedReason: string | null = null;
    try {
      checked = await checkStories({
        model: checker,
        cost,
        prompt: prompts.checkerPrompt,
        stories: written,
        articles: sourceStories,
      });
    } catch (error) {
      uncheckedReason =
        this.reasonFor('Checking the stories', cost, error) ?? 'The log has the details.';
    }

    const articles = new Map(sourceStories.flat().map((article) => [article.id, article]));
    const articleFor = (id: string): SourceArticle => {
      const article = articles.get(id);
      if (!article) throw new Error(`No article ${id}`);
      return article;
    };
    const stories = written.map((story, index) =>
      draftedStory(story, checked?.[index] ?? null, articleFor),
    );
    const finalStories: ScriptStory[] = stories.map((story) => ({
      title: story.title,
      sentences: story.sentences.map((sentence) => sentence.text),
    }));

    // Only for reading through, so a failure leaves it out and keeps the draft.
    let spanish: ScriptStory[] | null = null;
    if (input.spanish) {
      try {
        spanish = await translateStories({ model: translator, cost, stories: finalStories });
      } catch (error) {
        this.reasonFor('Translating the stories', cost, error);
      }
    }

    const summary = cost.summary();
    this.logger.log(`Drafted ${stories.length} stories for $${summary.dollars.toFixed(4)}`);

    return {
      script: buildScript(finalStories),
      stories,
      sources: uniqueSources(stories),
      spanish,
      cost: summary,
      uncheckedReason,
      sitesWithoutFeed: feeds.sitesWithoutFeed,
    };
  }

  // A pasted link is read whole, like a feed that carries the full text.
  private async pastedArticle(url: string): Promise<Article> {
    try {
      const page = await fetchArticle(url);
      return {
        title: page.title || url,
        url,
        site: new URL(url).hostname,
        published: null,
        summary: page.text.slice(0, 300),
        fullText: page.text,
      };
    } catch (error) {
      this.logger.warn(
        `Reading ${url} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new BadGatewayException(`Couldn't read the pasted link ${url}.`);
    }
  }

  // Gives each picked article an id the writer quotes, and its text.
  private async sourceArticles(
    picked: number[][],
    candidates: Article[],
  ): Promise<SourceArticle[][]> {
    let nextId = 1;
    const planned = picked.map((numbers) =>
      numbers.flatMap((number) => {
        const article = candidates[number];
        return article ? [{ id: `A${nextId++}`, article }] : [];
      }),
    );
    return Promise.all(
      planned.map((story) =>
        Promise.all(
          story.map(async ({ id, article }) => ({
            id,
            title: article.title,
            url: article.url,
            text: (await this.textOf(article)).slice(0, ARTICLE_CHARACTERS),
          })),
        ),
      ),
    );
  }

  // The feed's full text, or the page's. The summary when the page won't open: the quote
  // check then flags what it can't find.
  private async textOf(article: Article): Promise<string> {
    if (article.fullText) return article.fullText;
    try {
      return (await fetchArticle(article.url)).text;
    } catch (error) {
      this.logger.warn(
        `Reading ${article.url} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return article.summary;
    }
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

  // The full error goes to the log, with what the run cost so far, and to Sentry. The admin sees
  // the model's reason when there's one to act on.
  private reasonFor(step: string, cost: RunCost, error: unknown): string | null {
    const message = error instanceof Error ? error.message : String(error);
    this.logger.error(`${step} failed after $${cost.summary().dollars.toFixed(4)}: ${message}`);
    Sentry.captureException(error);
    return error instanceof ModelError ? error.message : null;
  }

  private async run<T>(step: string, cost: RunCost, call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      throw new BadGatewayException(
        `${step} failed. ${this.reasonFor(step, cost, error) ?? 'Try again.'}`,
      );
    }
  }
}
