import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PdfPrinter } from './pdf-printer';
import { PdfsController } from './pdfs.controller';
import { PdfsService } from './pdfs.service';

@Module({
  // For SignedInGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [PdfsController],
  providers: [PdfsService, PdfPrinter],
})
export class PdfsModule {}
