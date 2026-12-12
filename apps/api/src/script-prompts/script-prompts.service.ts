import { Inject, Injectable } from '@nestjs/common';
import type { ScriptPrompts, ScriptPromptsInput } from '@ebn/contracts';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { scriptPrompts } from '../db/schema';

const columns = {
  writerPrompt: scriptPrompts.writerPrompt,
  checkerPrompt: scriptPrompts.checkerPrompt,
  allowedSites: scriptPrompts.allowedSites,
  updatedAt: scriptPrompts.updatedAt,
};

@Injectable()
export class ScriptPromptsService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // Empty until the first save: the migration adds no row, so no prompt ever goes in the repo.
  async get(): Promise<ScriptPrompts> {
    const [row] = await this.db.select(columns).from(scriptPrompts).limit(1);
    if (!row) return { writerPrompt: '', checkerPrompt: '', allowedSites: [], updatedAt: null };

    return { ...row, updatedAt: row.updatedAt.toISOString() };
  }

  async save(input: ScriptPromptsInput): Promise<ScriptPrompts> {
    // Pasting the list twice shouldn't send a site twice.
    const values = { ...input, allowedSites: [...new Set(input.allowedSites)] };

    const [row] = await this.db
      .insert(scriptPrompts)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({
        target: scriptPrompts.id,
        set: { ...values, updatedAt: new Date() },
      })
      .returning(columns);
    const saved = row!; // An upsert that didn't throw returned its row.

    return { ...saved, updatedAt: saved.updatedAt.toISOString() };
  }
}
