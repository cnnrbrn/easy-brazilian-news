import { Module } from '@nestjs/common';

import { PdfPrinter } from './pdf-printer';
import { PdfsController } from './pdfs.controller';
import { PdfsService } from './pdfs.service';

@Module({
  controllers: [PdfsController],
  providers: [PdfsService, PdfPrinter],
})
export class PdfsModule {}
