import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

import { EmailModule } from '../email/email.module';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';

@Module({
  imports: [
    EmailModule,
    // In memory, which is enough for one API container. A restart resets the counts.
    ThrottlerModule.forRoot([{ ttl: 10 * 60_000, limit: 5 }]),
  ],
  controllers: [FeedbackController],
  providers: [FeedbackService],
})
export class FeedbackModule {}
