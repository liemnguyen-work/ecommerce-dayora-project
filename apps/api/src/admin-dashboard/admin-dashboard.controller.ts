import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, RolesGuard, Roles } from '../auth/auth.guard.js';
import { AdminDashboardService } from './admin-dashboard.service.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';

@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminDashboardController {
  constructor(
    private readonly service: AdminDashboardService,
  ) {}

  @Get()
  dashboard(@Query() query: DashboardQueryDto) {
    return this.service.dashboard(query);
  }
}
