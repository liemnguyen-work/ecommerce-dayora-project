/**
 * Xác thực cookie và kiểm tra vai trò trước khi cho phép truy cập API.
 */

import {
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/enums.js';
import { AuthService } from './auth.service.js';

// Thông tin người dùng chỉ được gắn sau khi xác thực thành công.
export interface AuthRequest {
  headers: { cookie?: string };
  user?: Awaited<ReturnType<AuthService['getUser']>>;
}

/**
 * Gắn danh sách vai trò được phép vào route để RolesGuard kiểm tra sau khi xác thực.
 */
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly auth: AuthService) {}

  /**
   * Đọc access_token từ cookie, xác minh token và nạp người dùng còn hợp lệ trước khi gắn vào
   * request.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const cookie = request.headers.cookie ?? '';
    const token = cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('access_token='))
      ?.slice('access_token='.length);

    if (!token) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }

    const userId = this.auth.verifyToken(token);
    request.user = await this.auth.getUser(userId);
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly reflector: Reflector) {}

  /**
   * Đối chiếu vai trò người dùng đã xác thực với quyền được khai báo ở controller hoặc phương thức.
   */
  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthRequest>();
    return !!request.user && roles.includes(request.user.role);
  }
}
