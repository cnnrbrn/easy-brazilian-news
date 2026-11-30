import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { sendFeedbackSchema, type SendFeedbackInput } from '@ebn/contracts';

import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { FeedbackService } from './feedback.service';

// Public: no login, so first-time visitors can send it.
@Controller('api/feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  // 204: nothing is stored, and there's nothing to send back.
  @Post()
  @HttpCode(204)
  send(@Body(new ZodValidationPipe(sendFeedbackSchema)) dto: SendFeedbackInput) {
    return this.feedback.send(dto);
  }
}
