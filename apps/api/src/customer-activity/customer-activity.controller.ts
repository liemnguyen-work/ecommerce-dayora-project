import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, type AuthRequest } from '../auth/auth.guard.js';
import { aiPurchaseInclude, withAiPurchases } from './ai-purchase-history.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Lịch sử cá nhân luôn lọc theo danh tính đã được máy chủ xác thực. */
@Controller('me')
@UseGuards(JwtAuthGuard)
export class CustomerActivityController {
  /** Dùng cùng một dịch vụ dữ liệu cho lịch sử tư vấn và sổ điểm của khách. */
  constructor(private readonly prisma: PrismaService) {}

  /** Lọc cả lượt hỏi và đơn liên quan theo tài khoản đăng nhập để khách chỉ thấy dữ liệu của mình. */
  @Get('ai-history')
  async history(@Req() req: AuthRequest, @Query('page') raw?: string) {
    const page = Math.max(1, Math.min(10000, Number(raw) || 1));
    const rows = await this.prisma.aiInteraction.findMany({ include: aiPurchaseInclude(req.user!.id), where: { userId: req.user!.id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (Math.floor(page) - 1) * 20, take: 20 });
    return rows.map(withAiPurchases);
  }

  /** Đọc song song số dư và các bút toán gần nhất, kèm mã đơn để khách đối chiếu từng lần thay đổi điểm. */
  @Get('loyalty')
  async loyalty(@Req() req: AuthRequest, @Query('page') raw?: string) {
    const page = Math.max(1, Math.min(10000, Math.floor(Number(raw) || 1)));
    const [user, entries] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { loyaltyPoints: true } }),
      this.prisma.loyaltyEntry.findMany({ where: { userId: req.user!.id }, include: { order: { select: { code: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 20, take: 20 }),
    ]);
    return { balance: user.loyaltyPoints, pointValue: 1000, earnSpend: 100000, entries };
  }
}
