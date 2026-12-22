/** Kiểm tra quyền xem và xóa đánh giá của quản trị viên, kể cả khi đánh giá không còn tồn tại. */

import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import type { ExecutionContext, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';

describe('Quản lý đánh giá của admin', () => {
  let app: INestApplication;
  const prisma = { review: { deleteMany: vi.fn(), findMany: vi.fn() } };
  beforeAll(async () => {
    // Hàm canActivate đọc vai trò từ x-test-role và mặc định là khách hàng nếu thiếu trường này.
    const module = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [ReviewsService, RolesGuard, { provide: PrismaService, useValue: prisma }],
    }).overrideGuard(JwtAuthGuard).useValue({ canActivate: (ctx: ExecutionContext) => {
      const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string>; user: { id: string; role: string } }>();
      req.user = { id: 'user-1', role: req.headers['x-test-role'] ?? 'CUSTOMER' };
      return true;
    } }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });
  afterAll(async () => { await app.close(); });

  it('chỉ admin xem danh sách có tên người viết và các trường đánh giá', async () => {
    const row = { id: 'r1', productId: 'p1', orderId: 'o1', rating: 4, comment: 'Tốt', createdAt: new Date('2026-12-01T00:00:00.000Z'), user: { fullName: 'Nguyễn Văn A' } };
    prisma.review.findMany.mockResolvedValueOnce([row]);
    await request(app.getHttpServer()).get('/api/admin/reviews').expect(403);
    expect(prisma.review.findMany).not.toHaveBeenCalled();
    await request(app.getHttpServer()).get('/api/admin/reviews').set('x-test-role', 'ADMIN').expect(200).expect([{ ...row, createdAt: row.createdAt.toISOString() }]);
    expect(prisma.review.findMany).toHaveBeenCalledWith({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, productId: true, orderId: true, rating: true, comment: true, createdAt: true, user: { select: { fullName: true } } },
    });
  });

  it('khách bị chặn, admin xóa hẳn, đánh giá không tồn tại trả 404', async () => {
    await request(app.getHttpServer()).delete('/api/admin/reviews/r1').expect(403);
    expect(prisma.review.deleteMany).not.toHaveBeenCalled();
    prisma.review.deleteMany.mockResolvedValueOnce({ count: 1 });
    await request(app.getHttpServer()).delete('/api/admin/reviews/r1').set('x-test-role', 'ADMIN').expect(200).expect({ deleted: true });
    expect(prisma.review.deleteMany).toHaveBeenCalledWith({ where: { id: 'r1' } });
    prisma.review.deleteMany.mockResolvedValueOnce({ count: 0 });
    await request(app.getHttpServer()).delete('/api/admin/reviews/missing').set('x-test-role', 'ADMIN').expect(404);
  });
});
