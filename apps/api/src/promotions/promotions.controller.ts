/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Controller, Get, Inject, Param } from '@nestjs/common';
import { PromotionsService } from './promotions.service.js';

@Controller('promotions')
export class PromotionsController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(PromotionsService) private readonly promotions: PromotionsService) {}

  /**
   * Tiếp nhận yêu cầu: tìm chương trình đang được phép hiển thị và lấy thông tin voucher liên kết
   * để trình bày điều kiện áp dụng.
   */
  @Get(':id')
  detail(@Param('id') id: string) { return this.promotions.detail(id); }

  /**
   * Tiếp nhận yêu cầu: lấy các chương trình đang hoạt động, đúng khoảng thời gian và thứ tự hiển
   * thị.
   */
  @Get()
  list() {
    return this.promotions.list();
  }
}
