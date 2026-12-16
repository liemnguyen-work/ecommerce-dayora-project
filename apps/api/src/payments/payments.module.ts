/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun thanh toán SePay.
 */

import { SepayWebhookController } from './sepay-webhook.controller.js';
import { SepayWebhookService } from './sepay-webhook.service.js';
import { SepayQrController } from './sepay-qr.controller.js';
import { SepayQrService } from './sepay-qr.service.js';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [SepayWebhookController, SepayQrController],
  providers: [SepayQrService, SepayWebhookService],
})
export class PaymentsModule {}
