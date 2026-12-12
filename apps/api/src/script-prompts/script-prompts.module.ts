import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ScriptPromptsController } from './script-prompts.controller';
import { ScriptPromptsService } from './script-prompts.service';

@Module({
  // For AdminGuard, which needs the auth instance.
  imports: [AuthModule],
  controllers: [ScriptPromptsController],
  providers: [ScriptPromptsService],
  // The script writer reads the prompts.
  exports: [ScriptPromptsService],
})
export class ScriptPromptsModule {}
