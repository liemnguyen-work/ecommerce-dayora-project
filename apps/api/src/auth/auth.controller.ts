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
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    private readonly rateLimit: AuthRateLimit,
  ) {}

  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      path: '/',
    };
  }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response, @Req() request: Request) {
  const user = await this.rateLimit.run(
  request,
  response,
  dto.email,
  () => this.auth.login(dto),
  'login',
);
    response.cookie('access_token', this.auth.signToken(user.id), {
      ...this.cookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return user;
  }

  @Post('oauth')
  async oauth(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) dto: OAuthDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const user = await this.rateLimit.run(request, response, 'oauth', () => this.auth.oauthLogin(dto.accessToken));
    response.cookie('access_token', this.auth.signToken(user.id), { ...this.cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return user;
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('access_token', this.cookieOptions());
    return { message: 'Đã đăng xuất' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() request: AuthRequest) {
    return request.user;
  }
}
