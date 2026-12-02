import { Body, Controller, Headers, HttpCode, Inject, Post } from '@nestjs/common';
import { SepayWebhookService } from './sepay-webhook.service.js';

@Controller('payments/sepay')
export class SepayWebhookController {
  constructor(@Inject(SepayWebhookService) private readonly service: SepayWebhookService) {}
  @Post('webhook')
  @HttpCode(200)
  webhook(@Headers('authorization') authorization: string | undefined, @Body() body: Record<string, unknown>) {
    return this.service.process(authorization, body);
  }
}
