/**
 * Quản trị tài khoản với bộ lọc vai trò và kiểm soát thay đổi trạng thái hoạt động.
 */


import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UserQueryDto } from './admin-users.dto.js';

const select = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  _count: { select: { orders: true } },
} as const;

@Injectable()
export class AdminUsersService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Lọc và phân trang tài khoản, chỉ trả các trường được phép dùng ở giao diện quản trị.
   */
  async list(query: UserQueryDto) {
    const page = query.page ?? 1;

    const where: Prisma.UserWhereInput = {
      role: 'CUSTOMER',
      ...(query.q
        ? {
            OR: [
              {
                email: {
                  contains: query.q,
                  mode: 'insensitive' as const,
                },
              },
              {
                fullName: {
                  contains: query.q,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select,
        orderBy: [
          { createdAt: 'desc' },
          { id: 'asc' },
        ],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: users.map(({ _count, ...user }) => ({
        ...user,
        orderCount: _count.orders,
      })),
      total,
      page,
    };
  }

  /**
   * Kiểm tra người thực hiện và các ràng buộc bảo vệ tài khoản quản trị trước khi đổi trạng thái
   * hoạt động.
   */
  async update(
    actorId: string,
    id: string,
    isActive: boolean,
  ) {
    if (actorId === id && !isActive) {
      throw new BadRequestException(
        'Không thể tự khóa tài khoản',
      );
    }

    try {
      const { _count, ...user } =
        await this.prisma.user.update({
          where: { id },
          data: { isActive },
          select,
        });

      return {
        ...user,
        orderCount: _count.orders,
      };
    } catch (error: unknown) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          'Không tìm thấy tài khoản',
        );
      }

      throw error;
    }
  }
}
