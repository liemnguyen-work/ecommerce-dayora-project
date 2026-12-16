/**
 * Quản trị nội dung ưu đãi, thời gian hiển thị, liên kết mua sắm và voucher đi kèm.
 */

import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PromotionDto } from './admin-promotions.dto.js';

@Injectable()
export class AdminPromotionsService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Lấy danh sách quản trị gồm cả chương trình đang tắt để người quản trị theo dõi nội dung.
   */
  async list() {
    const promotions = await this.prisma.promotion.findMany({ orderBy: [{ startsAt: 'desc' }, { id: 'asc' }] });
    return promotions.map((promotion) => ({ ...promotion, link: promotion.linkUrl }));
  }

  /**
   * Hợp nhất hai tên trường liên kết tương thích và từ chối khi chúng mâu thuẫn.
   */
  private resolveLink(dto: PromotionDto) {
    if (dto.link !== undefined && dto.linkUrl !== undefined && dto.link !== dto.linkUrl) {
      throw new BadRequestException('Liên kết không thống nhất');
    }
    return dto.link !== undefined ? dto.link : dto.linkUrl;
  }

  /**
   * Kiểm tra tiêu đề, đường dẫn nội bộ và thứ tự thời gian của chương trình.
   */
  private validate(data: { title?: string; linkUrl?: string | null; startsAt?: string | Date | null; endsAt?: string | Date | null }) {
    if (!data.title?.trim()) throw new BadRequestException('Thiếu tiêu đề');
    if (data.linkUrl != null && !/^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(data.linkUrl)) {
      throw new BadRequestException('Liên kết không hợp lệ');
    }
    const start = data.startsAt == null ? null : new Date(data.startsAt);
    const end = data.endsAt == null ? null : new Date(data.endsAt);
    if ((start && !Number.isFinite(start.getTime())) || (end && !Number.isFinite(end.getTime())) || (start && end && start >= end)) {
      throw new BadRequestException('Thời gian không hợp lệ');
    }
  }

  /**
   * Kiểm tra voucher liên kết tồn tại trước khi ghi chương trình ưu đãi.
   */
  private async validateVoucher(id: string | null | undefined) {
    if (id == null) return;
    const voucher = await this.prisma.voucher.findUnique({ where: { id }, select: { id: true } });
    if (!voucher) throw new BadRequestException('Mã giảm giá liên kết không tồn tại');
  }

  /**
   * Xác thực voucher và nội dung rồi tạo chương trình với các trường đã chuẩn hóa.
   */
  async create(dto: PromotionDto) {
    await this.validateVoucher(dto.voucherId);
    const linkUrl = this.resolveLink(dto);
    this.validate({ ...dto, linkUrl });
    const promotion = await this.prisma.promotion.create({
      data: {
        title: dto.title!.trim(), subtitle: dto.subtitle, imageUrl: dto.imageUrl?.trim(), linkUrl,
        description: dto.description?.trim() || null, terms: dto.terms?.trim() || null, voucherId: dto.voucherId,
        startsAt: dto.startsAt == null ? dto.startsAt : new Date(dto.startsAt),
        endsAt: dto.endsAt == null ? dto.endsAt : new Date(dto.endsAt),
        isActive: dto.isActive, sortOrder: dto.sortOrder,
      },
    });
    return { ...promotion, link: promotion.linkUrl };
  }

  /**
   * Ghép trường gửi lên với dữ liệu hiện tại để kiểm tra và chỉ cập nhật phần quản trị yêu cầu.
   */
  async update(id: string, dto: PromotionDto) {
    const current = await this.prisma.promotion.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Không tìm thấy khuyến mãi');
    await this.validateVoucher(dto.voucherId);
    const linkUrl = this.resolveLink(dto);
    this.validate({
      title: dto.title === undefined ? current.title : dto.title,
      linkUrl: linkUrl === undefined ? current.linkUrl : linkUrl,
      startsAt: dto.startsAt === undefined ? current.startsAt : dto.startsAt,
      endsAt: dto.endsAt === undefined ? current.endsAt : dto.endsAt,
    });
    const promotion = await this.prisma.promotion.update({
      where: { id },
      data: {
        title: dto.title?.trim(), subtitle: dto.subtitle, imageUrl: dto.imageUrl === null ? null : dto.imageUrl?.trim(), linkUrl,
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.terms !== undefined ? { terms: dto.terms?.trim() || null } : {}),
        ...(dto.voucherId !== undefined ? { voucherId: dto.voucherId } : {}),
        startsAt: dto.startsAt == null ? dto.startsAt : new Date(dto.startsAt),
        endsAt: dto.endsAt == null ? dto.endsAt : new Date(dto.endsAt),
        isActive: dto.isActive, sortOrder: dto.sortOrder,
      },
    });
    return { ...promotion, link: promotion.linkUrl };
  }
}
