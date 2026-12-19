import { Inject, Injectable } from '@nestjs/common';
import { chromium } from 'playwright-core';

import { ENV } from '../config/config.module';
import type { Env } from '../config/env';

export type PdfTheme = 'light' | 'dark';

// Prints the web app's print page in the browser container. See ADR 0013.
@Injectable()
export class PdfPrinter {
  constructor(@Inject(ENV) private readonly env: Env) {}

  async print(slug: string, theme: PdfTheme): Promise<Buffer> {
    // A new connection each time: the server starts a fresh Chromium for it and closes it after,
    // so a crashed browser never sticks around for the next PDF.
    const browser = await chromium.connect(this.env.BROWSER_URL, { timeout: 10_000 });

    try {
      const page = await browser.newPage();
      const url = new URL(`/episodes/${encodeURIComponent(slug)}/print`, this.env.WEB_URL);
      if (theme === 'dark') url.searchParams.set('theme', 'dark');

      const response = await page.goto(url.href, { waitUntil: 'load' });
      if (!response?.ok()) {
        throw new Error(`The print page answered ${response?.status()} for ${url.href}`);
      }
      // The load event doesn't wait for web fonts, and a PDF printed before them uses the fallback.
      await page.evaluate('document.fonts.ready');

      return await page.pdf({ format: 'A4', printBackground: true });
    } finally {
      await browser.close();
    }
  }
}
