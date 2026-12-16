/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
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
  CreateRuleSetDto,
  UpdateRuleSetDto,
} from './admin-rulesets.dto.js';

import {
  AdminRuleSetsService,
} from './admin-rulesets.service.js';

@Controller('admin/rulesets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminRuleSetsController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    @Inject(AdminRuleSetsService)
    private readonly service: AdminRuleSetsService,
  ) {}

  /**
   * Tiếp nhận yêu cầu: liệt kê các phiên bản quy tắc và trạng thái phục vụ quản trị.
   */
  @Get()
  list() {
    return this.service.list();
  }

  /**
   * Tiếp nhận yêu cầu: lấy một phiên bản quy tắc cùng lịch sử thay đổi để kiểm tra trước khi sửa
   * hoặc phát hành.
   */
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detail(id);
  }

  /**
   * Tiếp nhận yêu cầu: tạo phiên bản DRAFT mới từ dữ liệu quy tắc hợp lệ và ghi người thực hiện.
   */
  @Post()
  create(
    @Body() dto: CreateRuleSetDto,
    @Req() req: AuthRequest,
  ) {
    return this.service.create(
      dto,
      this.getActorId(req),
    );
  }

  /**
   * Tiếp nhận yêu cầu: chỉ sửa bản nháp có phiên bản dữ liệu còn khớp, lưu nhật ký thay đổi để truy
   * vết.
   */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRuleSetDto,
    @Req() req: AuthRequest,
  ) {
    return this.service.update(
      id,
      dto,
      this.getActorId(req),
    );
  }

  /**
   * Tiếp nhận yêu cầu: khóa việc phát hành, đối chiếu bản nháp rồi chuyển phiên bản sang PUBLISHED
   * nhất quán với checkout.
   */
  @Post(':id/publish')
  publish(
    @Param('id') id: string,
    @Req() req: AuthRequest,
  ) {
    return this.service.publish(
      id,
      this.getActorId(req),
    );
  }

  /**
   * Tiếp nhận yêu cầu: lấy mã người thực hiện đã xác thực để ghi nhật ký thay đổi quy tắc.
   */
  private getActorId(req: AuthRequest): string {
    if (!req.user) {
      throw new UnauthorizedException(
        'Phiên đăng nhập không hợp lệ',
      );
    }

    return req.user.id;
  }
}
