/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, Get, Inject, Patch, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, type AuthRequest } from '../auth/auth.guard.js';
import { MeService } from './me.service.js';
import { PasswordDto, ProfileDto, ViewedDto } from './me.dto.js';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(MeService) private readonly service: MeService) {}

  /**
   * Tiếp nhận yêu cầu: đọc các trường hồ sơ được phép trả về của tài khoản đã xác thực.
   */
  @Get('profile')
  profile(@Req() request: AuthRequest) {
    if (!request.user) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }
    return this.service.profile(request.user.id);
  }

  /**
   * Tiếp nhận yêu cầu: chỉ cập nhật những trường thông tin cá nhân được nghiệp vụ cho phép.
   */
  @Patch('profile')
  updateProfile(@Req() request: AuthRequest, @Body() dto: ProfileDto) {
    if (!request.user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    return this.service.updateProfile(request.user.id, dto);
  }

  /**
   * Tiếp nhận yêu cầu: đối chiếu mật khẩu hiện tại và băm mật khẩu mới trước khi cập nhật tài
   * khoản.
   */
  @Post('password')
  password(@Req() request: AuthRequest, @Body() dto: PasswordDto) {
    if (!request.user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    return this.service.password(request.user.id, dto);
  }

  /**
   * Tiếp nhận yêu cầu: kiểm tra sản phẩm rồi lưu hoặc cập nhật lượt xem của người dùng, giữ lịch sử
   * trong giới hạn.
   */
  @Post('viewed')
  recordViewed(@Req() request: AuthRequest, @Body() dto: ViewedDto) {
    if (!request.user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    return this.service.recordViewed(request.user.id, dto.productId);
  }

  /**
   * Tiếp nhận yêu cầu: trả các sản phẩm đã xem gần đây của tài khoản với dữ liệu sản phẩm được phép
   * hiển thị.
   */
  @Get('viewed')
  viewed(@Req() request: AuthRequest) {
    if (!request.user) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    return this.service.viewed(request.user.id);
  }
}
