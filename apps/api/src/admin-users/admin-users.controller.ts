/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, Get, Inject, Param, Patch, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard, type AuthRequest } from '../auth/auth.guard.js';
import { UserQueryDto, UserStatusDto } from './admin-users.dto.js';
import { AdminUsersService } from './admin-users.service.js';
@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminUsersController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(AdminUsersService) private readonly service: AdminUsersService) {}
  /**
   * Tiếp nhận yêu cầu: lọc và phân trang tài khoản, chỉ trả các trường được phép dùng ở giao diện
   * quản trị.
   */
  @Get() list(@Query() query: UserQueryDto) { return this.service.list(query); }
  /**
   * Lấy người thực hiện từ phiên và chuyển yêu cầu bật/tắt tài khoản sang dịch vụ kiểm tra.
   */
  @Patch(':id') update(
  @Req() req: AuthRequest,
  @Param('id') id: string,
  @Body() dto: UserStatusDto,
) {
  if (!req.user) {
    throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
  }
  return this.service.update(req.user.id, id, dto.isActive);
}}
