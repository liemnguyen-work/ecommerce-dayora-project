/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/auth.guard.js';
import { CreateOrderDto, PreviewDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';
import { CheckoutService } from './checkout.service.js';

type AuthRequest = {
  user: {
    id: string;
  };
};

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly orders: OrdersService,
    private readonly checkout: CheckoutService,
  ) {}

  /**
   * Tiếp nhận yêu cầu: tiếp nhận thông tin đặt hàng của tài khoản đã xác thực và chuyển sang giao
   * dịch tạo đơn.
   */
  @Post()
  create(
    @Req() req: AuthRequest,
    @Body() dto: CreateOrderDto,
  ) {
    return this.checkout.create(req.user.id, dto);
  }

  /**
   * Tiếp nhận yêu cầu: lọc đơn theo tài khoản để khách hàng chỉ nhận dữ liệu đơn của chính mình.
   */
  @Get()
  list(@Req() req: AuthRequest) {
    return this.orders.list(req.user.id);
  }

  /**
   * Tiếp nhận yêu cầu: lấy chi tiết đơn với mã người dùng để dịch vụ kiểm tra quyền sở hữu.
   */
  @Get(':id')
  detail(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ) {
    return this.checkout.detail(req.user.id, id);
  }

  /**
   * Tiếp nhận yêu cầu: yêu cầu hủy đơn thuộc người dùng hiện tại theo điều kiện nghiệp vụ.
   */
  @Post(':id/cancel')
  cancel(
    @Req() req: AuthRequest,
    @Param('id') id: string,
  ) {
    return this.checkout.cancel(req.user.id, id);
  }

  /**
   * Tiếp nhận yêu cầu: tính thử đơn theo giỏ, voucher và địa chỉ mà chưa tạo đơn thật.
   */
  @Post('preview')
  preview(
    @Req() req: AuthRequest,
    @Body() dto: PreviewDto,
  ) {
    return this.orders.preview(req.user.id, dto);
  }
}
