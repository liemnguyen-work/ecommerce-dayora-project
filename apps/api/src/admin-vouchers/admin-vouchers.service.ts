/**
 * Quản lý mã giảm giá và kiểm tra giới hạn sử dụng khi thay đổi cấu hình.
 */


import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  UpdateVoucherDto,
  VoucherQueryDto,
} from './admin-vouchers.dto.js';

const MAX_INT = 2147483647;

export type CreateVoucherInput = {
  code: string;
  description: string;
  startsAt: Date | string;
  endsAt: Date | string;
  percentOff?: number | null;
  amountOff?: number | null;
  maxDiscount?: number | null;
  minOrderValue?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  isActive?: boolean;
};

export type UpdateVoucherInput = UpdateVoucherDto & {
  isActive?: boolean;
};

@Injectable()
export class AdminVouchersService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}
  /**
   * Trả danh sách voucher cùng dữ liệu sử dụng phục vụ quản trị.
   */
  async list(query: VoucherQueryDto) {
    const now = new Date();
    const page = query.page ?? 1;
    const statusWhere: Record<NonNullable<VoucherQueryDto['status']>, Prisma.VoucherWhereInput> = {
      disabled: { isActive: false },
      expired: { isActive: true, endsAt: { lte: now } },
      scheduled: { isActive: true, startsAt: { gt: now }, endsAt: { gt: now } },
      active: { isActive: true, startsAt: { lte: now }, endsAt: { gt: now } },
    };
    const where: Prisma.VoucherWhereInput = {
      ...(query.q ? { code: { contains: query.q, mode: 'insensitive' } } : {}),
      ...(query.status ? statusWhere[query.status] : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.voucher.findMany({ where, orderBy: [{ code: 'asc' }, { id: 'asc' }], skip: (page - 1) * 20, take: 20, include: { _count: { select: { usages: true } } } }),
      this.prisma.voucher.count({ where }),
    ]);
    return {
      items: items.map(({ _count, ...voucher }) => ({
        ...voucher,
        usedCount: _count.usages,
        status: !voucher.isActive ? 'disabled' : voucher.endsAt <= now ? 'expired' : voucher.startsAt > now ? 'scheduled' : 'active',
      })),
      total,
      page,
    };
  }

  /**
   * Khóa voucher, đối chiếu thời gian và lượt đã dùng, chỉ cập nhật các trường được gửi hợp lệ.
   */
  async update(id: string, dto: UpdateVoucherInput) {
    const limit = dto.usageLimit;

    for (const value of [
      dto.usageLimit,
      dto.perUserLimit,
      dto.minOrderValue,
      dto.maxDiscount,
    ]) {
      if (
        value != null &&
        (
          !Number.isSafeInteger(value) ||
          value < 0 ||
          value > MAX_INT
        )
      ) {
        throw new BadRequestException(
          'Giá trị voucher không hợp lệ',
        );
      }
    }

    const data: Prisma.VoucherUpdateInput = {};

    if (dto.description !== undefined) {
      if (
        typeof dto.description !== 'string' ||
        !dto.description.trim()
      ) {
        throw new BadRequestException(
          'Mô tả voucher không được để trống',
        );
      }

      data.description = dto.description.trim();
    }

    if (dto.usageLimit !== undefined) {
      data.usageLimit = dto.usageLimit;
    }

    if (dto.perUserLimit !== undefined) {
      data.perUserLimit = dto.perUserLimit;
    }

    if (dto.minOrderValue !== undefined) {
      data.minOrderValue = dto.minOrderValue;
    }

    if (dto.maxDiscount !== undefined) {
      data.maxDiscount = dto.maxDiscount;
    }

    if (dto.isActive !== undefined) {
      if (typeof dto.isActive !== 'boolean') {
        throw new BadRequestException(
          'Trạng thái voucher không hợp lệ',
        );
      }

      data.isActive = dto.isActive;
    }

    return this.prisma.$transaction(async (tx) => {
      // Khóa voucher để bảo vệ giới hạn sử dụng.
      await tx.$queryRaw`
        SELECT "id"
        FROM "Voucher"
        WHERE "id" = ${id}
        FOR UPDATE
      `;

      const voucher = await tx.voucher.findUnique({
        where: { id },
      });

      if (!voucher) {
        throw new NotFoundException(
          'Không tìm thấy voucher',
        );
      }

      // Kiểm tra thời gian sau khi áp dụng PATCH.
      if (
        dto.startsAt !== undefined ||
        dto.endsAt !== undefined
      ) {
        if (
          (dto.startsAt !== undefined &&
            typeof dto.startsAt !== 'string') ||
          (dto.endsAt !== undefined &&
            typeof dto.endsAt !== 'string')
        ) {
          throw new BadRequestException(
            'Thời gian voucher không hợp lệ',
          );
        }

        const startsAt = dto.startsAt !== undefined
          ? new Date(dto.startsAt)
          : voucher.startsAt;

        const endsAt = dto.endsAt !== undefined
          ? new Date(dto.endsAt)
          : voucher.endsAt;

        if (
          !Number.isFinite(startsAt.getTime()) ||
          !Number.isFinite(endsAt.getTime()) ||
          startsAt >= endsAt
        ) {
          throw new BadRequestException(
            'Thời gian voucher không hợp lệ',
          );
        }
        if (dto.startsAt !== undefined) {
          data.startsAt = startsAt;
        }
        if (dto.endsAt !== undefined) {
          data.endsAt = endsAt;
        }
      }
      // Không giảm giới hạn dưới số lượt đã sử dụng.
      if (limit != null) {
        const usedCount = await tx.voucherUsage.count({
          where: { voucherId: id },
        });
        if (limit < usedCount) {
          throw new BadRequestException(
            'Giới hạn thấp hơn số lượt đã dùng',
          );
        }
      }
      // Chỉ cập nhật các trường được gửi.
      return tx.voucher.update({
        where: { id },
        data,
      });
    });
  }
  /**
   * Kiểm tra mã, thời gian, mức giảm và giới hạn rồi tạo voucher mới.
   */
  async create(dto: CreateVoucherInput) {
    const code = typeof dto.code === 'string' ? dto.code.trim().toUpperCase() : '';
    const description = typeof dto.description === 'string' ? dto.description.trim() : '';
    if (!code || !description) throw new BadRequestException('Thiếu mã hoặc mô tả');
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (!code || !Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || startsAt >= endsAt) {
      throw new BadRequestException('Mã hoặc thời gian voucher không hợp lệ');
    }
    if ((dto.percentOff == null) === (dto.amountOff == null)) {
      throw new BadRequestException('Chọn đúng một loại giảm giá');
    }
    if ((dto.percentOff != null && dto.percentOff < 1) || (dto.amountOff != null && dto.amountOff < 1)) {
      throw new BadRequestException('Mức giảm phải lớn hơn 0');
    }
    for (const value of [dto.percentOff, dto.amountOff, dto.maxDiscount, dto.minOrderValue, dto.usageLimit, dto.perUserLimit]) {
      if (value != null && (!Number.isSafeInteger(value) || value < 0)) {
        throw new BadRequestException('Giá trị voucher không hợp lệ');
      }
    }
    if (dto.percentOff != null && dto.percentOff > 100) {
      throw new BadRequestException('Phần trăm giảm không hợp lệ');
    }
    try {
      return await this.prisma.voucher.create({
        data: {
          code, description, startsAt, endsAt,
          percentOff: dto.percentOff,
          amountOff: dto.amountOff,
          maxDiscount: dto.maxDiscount,
          minOrderValue: dto.minOrderValue,
          usageLimit: dto.usageLimit,
          perUserLimit: dto.perUserLimit,
          isActive: dto.isActive,
        },
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('Mã voucher đã tồn tại');
      }
      throw error;
    }
  }
}
