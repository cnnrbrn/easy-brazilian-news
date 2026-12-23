import { Controller, Get, HttpCode, UseGuards } from '@nestjs/common';

import { AdminGuard } from './admin.guard';

@Controller('api/admin/me')
@UseGuards(AdminGuard)
export class AdminCheckController {
  // The admin app asks this before showing any screen, so the allowlist stays on the server.
  @Get()
  @HttpCode(204)
  check() {}
}
