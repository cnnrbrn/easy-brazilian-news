import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { sendFeedbackSchema, type SendFeedbackInput } from '@ebn/contracts';

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { FeedbackService } from './feedback.service';

// Public: no login, so first-time visitors can send it. Up to 5 messages per IP every 10 minutes.
@Controller('api/feedback')
@UseGuards(ThrottlerGuard)
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  // 204: nothing is stored, and there's nothing to send back.
  @Post()
  @HttpCode(204)
  send(@Body(new ZodValidationPipe(sendFeedbackSchema)) dto: SendFeedbackInput) {
    return this.feedback.send(dto);
  }
}
