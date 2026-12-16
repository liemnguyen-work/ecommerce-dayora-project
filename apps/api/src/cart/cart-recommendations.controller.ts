/**
 * Tuyến gợi ý sản phẩm theo giỏ của tài khoản đã xác thực.
 */

import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { CatalogService } from '../catalog/catalog.service.js';

@Controller('cart/recommendations')
@UseGuards(JwtAuthGuard)
export class CartRecommendationsController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly catalog: CatalogService) {}

  /**
   * Lấy mã tài khoản từ phiên và chuyển giỏ hiện tại sang bộ gợi ý sản phẩm.
   */
  @Get()
  get(@Req() req: { user: { id: string } }) {
    return this.catalog.recommendationsForCart(req.user.id);
  }
}
