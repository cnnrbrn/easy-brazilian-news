import { Module } from '@nestjs/common';

import { AdminCheckController } from './admin-check.controller';
import { AuthModule } from './auth.module';

// Not inside AuthModule: AdminGuard imports AUTH from it, and that circular import leaves AUTH undefined.
@Module({
  imports: [AuthModule],
  controllers: [AdminCheckController],
})
export class AdminCheckModule {}
