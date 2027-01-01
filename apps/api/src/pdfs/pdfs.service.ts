import { BadGatewayException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { and, eq } from 'drizzle-orm';

import { DRIZZLE, type Database } from '../db/drizzle.module';
import { episodePdfs, episodes } from '../db/schema';
import { PdfPrinter, type PdfTheme } from './pdf-printer';

@Injectable()
export class PdfsService {
  private readonly logger = new Logger('Pdfs');

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly printer: PdfPrinter,
  ) {}

  // The saved PDF if the episode hasn't changed since it was made, or a new one, saved for next time.
  async findOrPrint(slug: string, theme: PdfTheme): Promise<Buffer> {
    const [row] = await this.db
      .select({
        episodeId: episodes.id,
        updatedAt: episodes.updatedAt,
        pdf: episodePdfs.pdf,
        builtFrom: episodePdfs.builtFrom,
      })
      .from(episodes)
      .leftJoin(
        episodePdfs,
        and(eq(episodePdfs.episodeId, episodes.id), eq(episodePdfs.theme, theme)),
      )
      .where(and(eq(episodes.slug, slug), eq(episodes.status, 'published')));

    if (!row) throw new NotFoundException(`Episode ${slug} not found`);

    // Compared here, not in SQL: Postgres keeps microseconds, a JS Date only milliseconds, so the
    // saved copy would never equal updated_at in SQL. Both sides here are cut to milliseconds.
    if (row.pdf && row.builtFrom?.getTime() === row.updatedAt.getTime()) return row.pdf;

    // Reported here: Nest doesn't log the 502 or its cause, and Sentry ignores it.
    const pdf = await this.printer.print(slug, theme).catch((error) => {
      this.logger.error(`The browser failed to print ${slug} (${theme})`, error);
      Sentry.captureException(error);
      throw new BadGatewayException('The browser failed to print the PDF');
    });

    // If two downloads print at once, both save the same PDF and the second one wins.
    await this.db
      .insert(episodePdfs)
      .values({ episodeId: row.episodeId, theme, builtFrom: row.updatedAt, pdf })
      .onConflictDoUpdate({
        target: [episodePdfs.episodeId, episodePdfs.theme],
        set: { builtFrom: row.updatedAt, pdf },
      });

    return pdf;
  }
}
