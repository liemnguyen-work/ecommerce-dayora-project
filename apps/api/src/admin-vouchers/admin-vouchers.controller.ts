/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, Get, Inject, Param, Patch, Post, Query, UseGuards, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guard.js';
import {
  ActiveDto,
  CreateVoucherDto,
  UpdateVoucherDto,
  VoucherQueryDto,
} from './admin-vouchers.dto.js';
import { AdminVouchersService } from './admin-vouchers.service.js';

@Controller('admin/vouchers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminVouchersController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(AdminVouchersService) private readonly service: AdminVouchersService) {}

  /**
   * Tiếp nhận yêu cầu: trả danh sách voucher cùng dữ liệu sử dụng phục vụ quản trị.
   */
  @Get()
  list(@Query(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) query: VoucherQueryDto) {
    return this.service.list(query);
  }

  /**
   * Tiếp nhận yêu cầu: kiểm tra mã, thời gian, mức giảm và giới hạn rồi tạo voucher mới.
   */
  @Post()
  create(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: CreateVoucherDto) {
    return this.service.create(dto);
  }

  /**
   * Tiếp nhận yêu cầu: khóa voucher, đối chiếu thời gian và lượt đã dùng, chỉ cập nhật các trường
   * được gửi hợp lệ.
   */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: UpdateVoucherDto,
  ) {
    return this.service.update(id, dto);
  }
  /**
   * Tiếp nhận yêu cầu: nhận yêu cầu bật/tắt voucher và chuyển qua kiểm tra nghiệp vụ tại dịch vụ.
   */
  @Patch(':id/active')
  active(
    @Param('id') id: string,
    @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: ActiveDto,
  ) {
    return this.service.update(id, dto);
  }
}
