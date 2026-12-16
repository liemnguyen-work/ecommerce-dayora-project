/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guard.js';
import { PromotionActiveDto, PromotionDto } from './admin-promotions.dto.js';
import { AdminPromotionsService } from './admin-promotions.service.js';

@Controller('admin/promotions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminPromotionsController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(AdminPromotionsService) private readonly service: AdminPromotionsService) {}
  /**
   * Tiếp nhận yêu cầu: lấy danh sách quản trị gồm cả chương trình đang tắt để người quản trị theo
   * dõi nội dung.
   */
  @Get() list() { return this.service.list(); }
  /**
   * Tiếp nhận yêu cầu: xác thực voucher và nội dung rồi tạo chương trình với các trường đã chuẩn
   * hóa.
   */
  @Post() create(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: PromotionDto) { return this.service.create(dto); }
  /**
   * Tiếp nhận yêu cầu: nhận yêu cầu bật/tắt chương trình ưu đãi và chuyển qua dịch vụ cập nhật.
   */
  @Patch(':id/active') setActive(@Param('id') id: string, @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: PromotionActiveDto) { return this.service.update(id, dto); }
  /**
   * Tiếp nhận yêu cầu: ghép trường gửi lên với dữ liệu hiện tại để kiểm tra và chỉ cập nhật phần
   * quản trị yêu cầu.
   */
  @Patch(':id') update(@Param('id') id: string, @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: PromotionDto) { return this.service.update(id, dto); }
}
