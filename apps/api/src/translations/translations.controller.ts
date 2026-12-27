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
import {
  translateWordSchema,
  type TranslateWordInput,
  type TranslateWordResponse,
} from '@ebn/contracts';
import { fromNodeHeaders } from 'better-auth/node';
import type { IncomingHttpHeaders } from 'node:http';

import type { Auth } from '../auth/auth';
import { AUTH } from '../auth/auth.module';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { DailyLimitService } from './daily-limit.service';
import { TranslationsService } from './translations.service';

// No guard: logged-out readers can translate too, with a smaller daily limit.
@Controller('api/episodes')
export class TranslationsController {
  constructor(
    private readonly translations: TranslationsService,
    private readonly dailyLimit: DailyLimitService,
    @Inject(AUTH) private readonly auth: Auth,
  ) {}

  // 200, not Nest's usual 201 for a POST: the reader hasn't created anything.
  @Post(':slug/translations')
  @HttpCode(200)
  async translate(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(translateWordSchema)) { transcriptPosition }: TranslateWordInput,
    @Headers() headers: IncomingHttpHeaders,
    @Ip() ipAddress: string,
  ): Promise<TranslateWordResponse> {
    // Before the limit, so a word that doesn't exist isn't counted.
    const wordInSentence = await this.translations.findPublishedWord(slug, transcriptPosition);

    const session = await this.auth.api.getSession({ headers: fromNodeHeaders(headers) });
    const reader = session ? { userId: session.user.id } : { ipAddress };

    const isWithinLimit = await this.dailyLimit.countTranslation(reader);
    if (!isWithinLimit) {
      throw new HttpException('No translations left today', HttpStatus.TOO_MANY_REQUESTS);
    }

    return { translation: await this.translations.findOrTranslate(wordInSentence) };
  }
}
