/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth.guard.js';
import { aiGuestSession } from '../customer-activity/ai-purchase-history.js';
import { CartService } from './cart.service.js';
import { AddItemDto, BulkDto, QuantityDto } from './cart.dto.js';

type AuthRequest = {
  headers?: { cookie?: string };
  user: {
    id: string;
  };
};

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly cart: CartService) {}

  /**
   * Tiếp nhận yêu cầu: lấy giỏ của người dùng đang đăng nhập.
   */
  @Get()
  get(@Req() req: AuthRequest) {
    return this.cart.get(req.user.id);
  }

  /**
   * Tiếp nhận yêu cầu: thêm một dòng hàng vào giỏ của tài khoản đã xác thực.
   */
  @Post('items')
  addItem(
    @Req() req: AuthRequest,
    @Body() dto: AddItemDto,
  ) {
    return this.cart.add(req.user.id, {
      ...(dto.onlyIfProductAbsent ? { onlyIfProductAbsent: true } : {}),
      items: [
        {
          skuId: dto.skuId,
          quantity: dto.quantity,
        },
      ],
    });
  }

  /**
   * Tiếp nhận yêu cầu: nhận nhiều dòng của bộ đồ và thông tin quy tắc để dịch vụ kiểm tra trước khi
   * thêm giỏ.
   */
  @Post('items/bulk')
  addBulk(
    @Req() req: AuthRequest,
    @Body() dto: BulkDto,
  ) {
    return this.cart.add(req.user.id, dto, aiGuestSession(req.headers?.cookie));
  }

  /**
   * Tiếp nhận yêu cầu: chuyển yêu cầu đổi số lượng cùng mã người dùng để kiểm tra quyền sở hữu dòng
   * giỏ.
   */
  @Patch('items/:id')
  update(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: QuantityDto,
  ) {
    return this.cart.update(
      req.user.id,
      id,
      dto.quantity,
    );
  }

  /**
   * Tiếp nhận yêu cầu: chuyển yêu cầu xóa dòng trong giỏ của người dùng đã xác thực.
   */
  @Delete('items/:id')
  remove(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ) {
    return this.cart.remove(req.user.id, id);
  }

  /**
   * Tiếp nhận yêu cầu: yêu cầu xóa toàn bộ giỏ của người dùng đang đăng nhập.
   */
  @Delete()
  clear(@Req() req: AuthRequest) {
    return this.cart.clear(req.user.id);
  }
}
