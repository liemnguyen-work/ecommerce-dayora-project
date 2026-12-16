/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Controller, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { SepayQrService } from './sepay-qr.service.js';

@Controller('payments/sepay')
export class SepayQrController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(SepayQrService) private readonly service: SepayQrService) {}

  /**
   * Tiếp nhận yêu cầu: khóa đơn, kiểm tra chủ sở hữu/trạng thái/thời hạn rồi tạo bản ghi thanh toán
   * chờ và QR đúng số tiền, mã đơn.
   */
  @Post(':orderId')
  @UseGuards(JwtAuthGuard)
  create(@Req() req: { user: { id: string } }, @Param('orderId') orderId: string) {
    return this.service.create(req.user.id, orderId);
  }
}
