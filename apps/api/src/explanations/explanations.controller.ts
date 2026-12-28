import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Ip,
  Param,
  Post,
} from '@nestjs/common';
import { explainWordSchema, type ExplainWordInput, type ExplainWordResponse } from '@ebn/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'node:http';

import type { Auth } from '../auth/auth';
import { AUTH } from '../auth/auth.module';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { DailyLimitService } from '../translations/daily-limit.service';
import { ExplanationsService } from './explanations.service';

// No guard: logged-out readers get explanations too, with a smaller daily limit.
@Controller('api/episodes')
export class ExplanationsController {
  constructor(
    private readonly explanations: ExplanationsService,
    private readonly dailyLimit: DailyLimitService,
    @Inject(AUTH) private readonly auth: Auth,
  ) {}

  // 200, not Nest's usual 201 for a POST: the reader hasn't created anything.
  @Post(':slug/explanations')
  @HttpCode(200)
  async explain(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(explainWordSchema)) { transcriptPosition }: ExplainWordInput,
    @Headers() headers: IncomingHttpHeaders,
    @Ip() ipAddress: string,
  ): Promise<ExplainWordResponse> {
    // Before the limit, so a word that doesn't exist isn't counted.
    const wordToExplain = await this.explanations.findPublishedWord(slug, transcriptPosition);

    const session = await this.auth.api.getSession({ headers: fromNodeHeaders(headers) });
    const reader = session ? { userId: session.user.id } : { ipAddress };

    const isWithinLimit = await this.dailyLimit.countExplanation(reader);
    if (!isWithinLimit) {
      throw new HttpException('No explanations left today', HttpStatus.TOO_MANY_REQUESTS);
    }

    return { explanation: await this.explanations.findOrExplain(wordToExplain) };
  }
}
