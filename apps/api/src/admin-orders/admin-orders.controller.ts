/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import {
  JwtAuthGuard,
  RolesGuard,
  Roles,
  type AuthRequest,
} from '../auth/auth.guard.js';

import {
  OrdersQueryDto,
  UpdateStatusDto,
} from './admin-orders.dto.js';

import { AdminOrdersService } from './admin-orders.service.js';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminOrdersController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly orders: AdminOrdersService,
  ) {}

  /**
   * Tiếp nhận yêu cầu: kết hợp bộ lọc, tìm kiếm và phân trang đơn cho quản trị viên.
   */
  @Get()
  list(@Query() query: OrdersQueryDto) {
    return this.orders.list(query);
  }

  /**
   * Tiếp nhận yêu cầu: lấy chi tiết đơn, các dòng hàng và thông tin cần đối chiếu khi xử lý đơn.
   */
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.orders.detail(id);
  }

  /**
   * Tiếp nhận yêu cầu: kiểm tra trạng thái kỳ vọng và bước chuyển hợp lệ, cập nhật đơn cùng nhật ký
   * và tài nguyên liên quan trong giao dịch.
   */
  @Patch(':id/status')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @Req() req: AuthRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException(
        'Phiên đăng nhập không hợp lệ',
      );
    }

    return this.orders.update(id, dto, req.user.id);
  }
}
