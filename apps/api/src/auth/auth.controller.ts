/**
 * Các route đăng nhập và đăng xuất, quản lý cookie HttpOnly ở phía máy chủ.
 */

import { Body, Controller, Get, Post, Req, Res, UseGuards, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { LoginDto, OAuthDto, RegisterDto } from './auth.dto.js';
import { JwtAuthGuard } from './auth.guard.js';
import type { AuthRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { AuthRateLimit } from '../common/auth-rate-limit.js';

@Controller('auth')
export class AuthController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    private readonly rateLimit: AuthRateLimit,
  ) {}

  /**
   * Chọn thuộc tính cookie theo môi trường để JavaScript không đọc được token và chỉ gửi qua kết
   * nối phù hợp.
   */
  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      path: '/',
    };
  }

  /**
   * Tiếp nhận dữ liệu đăng ký đã qua DTO và chuyển cho nghiệp vụ tài khoản.
   */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  /**
   * Giới hạn số lần thử đăng nhập rồi cấp cookie access_token khi thông tin hợp lệ.
   */
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response, @Req() request: Request) {
  const user = await this.rateLimit.run(
  request,
  response,
  dto.email,
  () => this.auth.login(dto),
);
    response.cookie('access_token', this.auth.signToken(user.id), {
      ...this.cookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return user;
  }

  /**
   * Đổi kết quả đăng nhập OAuth đã được xác minh thành cookie phiên của DAYORA.
   */
  @Post('oauth')
  async oauth(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: OAuthDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const user = await this.rateLimit.run(request, response, 'oauth', () => this.auth.oauthLogin(dto.accessToken));
    response.cookie('access_token', this.auth.signToken(user.id), { ...this.cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return user;
  }

  /**
   * Xóa cookie phiên theo cùng cấu hình đã dùng khi đăng nhập.
   */
  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('access_token', this.cookieOptions());
    return { message: 'Đã đăng xuất' };
  }

  /**
   * Trả thông tin tài khoản từ phiên đã được guard xác thực.
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() request: AuthRequest) {
    return request.user;
  }
}
