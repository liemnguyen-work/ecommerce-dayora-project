/**
 * Ưu đãi công khai và thông tin voucher liên kết theo điều kiện hiển thị.
 */

import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PromotionsService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Tìm chương trình đang được phép hiển thị và lấy thông tin voucher liên kết để trình bày điều
   * kiện áp dụng.
   */
  async detail(id: string) {
    const now = new Date();
    const promotion = await this.prisma.promotion.findFirst({
      where: { id, isActive: true, AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ] },
      select: { id: true, title: true, subtitle: true, description: true, terms: true,
        imageUrl: true, linkUrl: true, startsAt: true, endsAt: true,
        voucher: { select: { code: true, description: true, percentOff: true, amountOff: true,
          maxDiscount: true, minOrderValue: true, perUserLimit: true, startsAt: true, endsAt: true,
          isActive: true, usageLimit: true, _count: { select: { usages: true } } } },
      },
    });
    if (!promotion) throw new NotFoundException('Ưu đãi không tồn tại hoặc đã kết thúc');
    const { voucher, ...result } = promotion;
    if (!voucher) return { ...result, voucher: null };
    const available = voucher.isActive && voucher.startsAt <= now && voucher.endsAt > now &&
      (voucher.usageLimit === null || voucher._count.usages < voucher.usageLimit);
    return { ...result, voucher: { code: voucher.code, description: voucher.description,
      percentOff: voucher.percentOff, amountOff: voucher.amountOff, maxDiscount: voucher.maxDiscount,
      minOrderValue: voucher.minOrderValue, perUserLimit: voucher.perUserLimit,
      startsAt: voucher.startsAt, endsAt: voucher.endsAt, available } };
  }

  /**
   * Lấy các chương trình đang hoạt động, đúng khoảng thời gian và thứ tự hiển thị.
   */
  list() {
    const now = new Date();
    return this.prisma.promotion.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        ],
      },
      select: {
        id: true,
        title: true,
        subtitle: true,
        imageUrl: true,
        linkUrl: true,
        startsAt: true,
        endsAt: true,
      },
      orderBy: [
        { sortOrder: 'asc' },
        { startsAt: 'desc' },
        { id: 'asc' },
      ],
    });
  }
}
