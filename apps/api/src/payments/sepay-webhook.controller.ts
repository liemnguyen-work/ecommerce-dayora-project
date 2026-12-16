/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, Headers, HttpCode, Inject, Post } from '@nestjs/common';
import { SepayWebhookService } from './sepay-webhook.service.js';

@Controller('payments/sepay')
export class SepayWebhookController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(SepayWebhookService) private readonly service: SepayWebhookService) {}
  /**
   * Tiếp nhận yêu cầu: nhận thông báo SePay và chuyển cả thông tin xác thực lẫn nội dung sang dịch
   * vụ đối soát.
   */
  @Post('webhook')
  @HttpCode(200)
  webhook(@Headers('authorization') authorization: string | undefined, @Body() body: Record<string, unknown>) {
    return this.service.process(authorization, body);
  }
}
