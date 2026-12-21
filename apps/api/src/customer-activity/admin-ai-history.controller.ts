import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guard.js';
import { aiPurchaseInclude, withAiPurchases } from './ai-purchase-history.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Chỉ quản trị viên được xem các lượt hỏi AI của cả khách và người đã đăng nhập. */
@Controller('admin/ai-history')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminAiHistoryController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  async list(@Query('page') raw?: string) {
    const page = Math.max(1, Math.min(10000, Math.floor(Number(raw) || 1)));
    const rows = await this.prisma.aiInteraction.findMany({ include: { ...aiPurchaseInclude(), user: { select: { fullName: true, email: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 20, take: 20 });
    return rows.map(withAiPurchases);
  }
}
