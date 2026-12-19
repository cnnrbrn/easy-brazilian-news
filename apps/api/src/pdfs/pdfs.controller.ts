import { Controller, Get, Param, Query, StreamableFile } from '@nestjs/common';
import { z } from 'zod';

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PdfsService } from './pdfs.service';

// `?theme=dark` for the dark PDF; light without it.
const pdfQuerySchema = z.object({ theme: z.enum(['light', 'dark']).default('light') });

// No guard: anyone can download a published episode's PDF, for now. Accounts will add a login.
@Controller('api/episodes')
export class PdfsController {
  constructor(private readonly pdfs: PdfsService) {}

  @Get(':slug/pdf')
  async download(
    @Param('slug') slug: string,
    @Query(new ZodValidationPipe(pdfQuerySchema)) { theme }: z.infer<typeof pdfQuerySchema>,
  ) {
    const pdf = await this.pdfs.findOrPrint(slug, theme);
    const filename = theme === 'dark' ? `${slug}-dark.pdf` : `${slug}.pdf`;

    // attachment: the browser saves the file instead of opening it in a tab.
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
    });
  }
}
