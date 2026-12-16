/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, RolesGuard, Roles } from '../auth/auth.guard.js';
import { AdminDashboardService } from './admin-dashboard.service.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';

@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminDashboardController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly service: AdminDashboardService,
  ) {}

  /**
   * Tiếp nhận yêu cầu: tổng hợp doanh thu, đơn, khách hàng và sản phẩm theo các điều kiện thời gian
   * và trạng thái nghiệp vụ.
   */
  @Get()
  dashboard(@Query() query: DashboardQueryDto) {
    return this.service.dashboard(query);
  }
}
