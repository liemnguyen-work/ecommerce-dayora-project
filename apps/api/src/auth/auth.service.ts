/**
 * Nghiệp vụ tài khoản, đăng nhập, xác minh OAuth và ký token của DAYORA.
 */

import { ConflictException, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto, RegisterDto } from './auth.dto.js';
import { hashPassword, verifyPassword } from './password.js';

// Thời hạn token tính bằng giây.
const TOKEN_LIFETIME = 7 * 24 * 60 * 60;
// Bản băm giả dùng chung để vẫn chạy xác minh khi không tìm thấy tài khoản.
const DUMMY_HASH = hashPassword('dayora-dummy-password');
const publicUser = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  private readonly secret: string;

  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret || !secret.trim()) {
      throw new Error('JWT_SECRET is required');
    }
    this.secret = secret;
  }

  /**
   * Xác minh danh tính OAuth với Supabase, liên kết tài khoản nội bộ và kiểm tra trạng thái hoạt
   * động.
   */
  async oauthLogin(accessToken: string) {
    const url = this.config.get<string>('SUPABASE_URL')?.trim();
    const key = this.config.get<string>('SUPABASE_ANON_KEY')?.trim();
    if (!url || !key) throw new ServiceUnavailableException('OAuth configuration unavailable');
    let identity: { email?: unknown; email_confirmed_at?: unknown; user_metadata?: { full_name?: string; name?: string } };
    try {
      const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
        headers: { Authorization: `Bearer ${accessToken}`, apikey: key },
        signal: AbortSignal.timeout(10000),
      });
      if (response.status !== 200) throw new Error('Invalid identity');
      identity = await response.json();
    } catch {
      throw new UnauthorizedException('Invalid OAuth login');
    }
    if (!identity || typeof identity.email !== 'string' || !identity.email.trim() || !identity.email_confirmed_at) {
      throw new UnauthorizedException('Invalid OAuth login');
    }
    const email = identity.email.trim().toLowerCase();
    let user = await this.prisma.user.findUnique({ where: { email }, select: publicUser });
    if (!user) {
      const passwordHash = await hashPassword(randomBytes(32).toString('hex'));
      const fullName = identity.user_metadata?.full_name || identity.user_metadata?.name || email.split('@')[0];
      try {
        user = await this.prisma.user.create({ data: { email, fullName, passwordHash }, select: publicUser });
      } catch (error: unknown) {
        if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 'P2002') throw error;
        user = await this.prisma.user.findUnique({ where: { email }, select: publicUser });
        if (!user) throw error;
      }
    }
    if (!user.isActive) throw new UnauthorizedException('Invalid OAuth login');
    return user;
  }
  /**
   * Kiểm tra email trùng, băm mật khẩu với salt và tạo tài khoản khách hàng.
   */
  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictException('Email đã được sử dụng');
    }

    const passwordHash = await hashPassword(dto.password);
    try {
      return await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: dto.fullName,
          phone: dto.phone,
        },
        select: publicUser,
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('Email đã được sử dụng');
      }
      throw error;
    }
  }

  /**
   * Nạp tài khoản theo ID và từ chối phiên của người dùng không còn được phép hoạt động.
   */
  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUser,
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }
    return user;
  }

  /**
   * Kiểm tra email, mật khẩu và trạng thái tài khoản trước khi cấp phiên đăng nhập.
   */
  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const passwordMatches = await verifyPassword(dto.password, user?.passwordHash ?? await DUMMY_HASH);
    if (!user || !user.isActive || !passwordMatches) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  /**
   * Ký JWT HS256 chứa định danh và thời hạn để backend có thể xác minh phiên mà không tin dữ liệu
   * trình duyệt.
   */
  signToken(id: string): string {
    const header = { alg: 'HS256', typ: 'JWT' };
    const payload = {
      sub: id,
      exp: Math.floor(Date.now() / 1000) + TOKEN_LIFETIME,
    };
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const content = `${encodedHeader}.${encodedPayload}`;
    const signature = createHmac('sha256', this.secret)
      .update(content)
      .digest('base64url');

    return `${content}.${signature}`;
  }

  /**
   * Kiểm tra cấu trúc, chữ ký và thời hạn JWT, chỉ trả ID người dùng khi mọi kiểm tra đều hợp lệ.
   */
  verifyToken(token: string): string {
    try {
      const parts = token.split('.');
      if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) {
        throw new Error('Invalid token format');
      }

      const [headerPart, payloadPart, signaturePart] = parts;
      const content = `${headerPart}.${payloadPart}`;
      const expected = createHmac('sha256', this.secret).update(content).digest();
      const received = Buffer.from(signaturePart, 'base64url');

      // Kiểm tra độ dài trước khi so sánh để timingSafeEqual không ném lỗi.
      if (
        received.length !== expected.length ||
        received.toString('base64url') !== signaturePart ||
        !timingSafeEqual(received, expected)
      ) {
        throw new Error('Invalid signature');
      }

      const header: unknown = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
      const payload: unknown = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));

      if (
        typeof header !== 'object' || header === null ||
        !('alg' in header) || header.alg !== 'HS256' ||
        typeof payload !== 'object' || payload === null ||
        !('sub' in payload) || typeof payload.sub !== 'string' || !payload.sub.trim() ||
        !('exp' in payload) || typeof payload.exp !== 'number' ||
        !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)
      ) {
        throw new Error('Invalid token claims');
      }

      return payload.sub;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }
  }
}
