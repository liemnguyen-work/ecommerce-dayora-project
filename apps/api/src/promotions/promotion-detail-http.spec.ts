/** Kiểm tra quyền chỉnh sửa và khả năng hiển thị nội dung ưu đãi công khai sau khi quản trị viên cập nhật. */

import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';
import { AdminPromotionsController } from './admin-promotions.controller';
import { AdminPromotionsService } from './admin-promotions.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guard';
import { configureSecurity } from '../common/security';

describe('Promotion detail HTTP with real guards and validation, isolated Prisma', () => {
  let app: INestApplication;
  let row = { id: 'p1', title: 'Ban đầu', description: null as string | null, terms: null as string | null, subtitle: null, imageUrl: null, linkUrl: '/san-pham', startsAt: null, endsAt: null, isActive: true, voucherId: null as string | null };
  const voucher = { id: 'v1', code: 'DAYORA10', description: 'Giảm', percentOff: 10, amountOff: null, maxDiscount: 50000, minOrderValue: 300000, perUserLimit: 1, startsAt: new Date('2026-01-01'), endsAt: new Date('2028-01-01'), isActive: true, usageLimit: 20, _count: { usages: 0 } };
  const prisma = {
    promotion: {
      findMany: vi.fn(async () => [row]), findUnique: vi.fn(async () => row),
      findFirst: vi.fn(async ({ where }) => row.id === where.id && row.isActive ? { ...row, voucher: row.voucherId ? voucher : null } : null),
      update: vi.fn(async ({ data }) => { row = { ...row, ...Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) }; return row; }),
      create: vi.fn(),
    }, voucher: { findUnique: vi.fn(async ({ where }) => where.id === 'v1' ? voucher : null) },
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [PromotionsController, AdminPromotionsController], providers: [PromotionsService, AdminPromotionsService, JwtAuthGuard, RolesGuard,
      { provide: PrismaService, useValue: prisma },
      // verifyToken dùng mã thử làm định danh. getUser chỉ cấp quyền quản trị cho mã admin-token.
      { provide: AuthService, useValue: { verifyToken: (token: string) => token, getUser: async (id: string) => ({ id, role: id === 'admin-token' ? 'ADMIN' : 'CUSTOMER' }) } },
    ] }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); configureSecurity(app, false, 'http://localhost:5173'); await app.init();
  });
  afterAll(async () => app.close());
  it('public read needs no session, while admin reads/writes require ADMIN', async () => {
    await request(app.getHttpServer()).get('/api/promotions/p1').expect(200);
    await request(app.getHttpServer()).get('/api/admin/promotions').expect(401);
    await request(app.getHttpServer()).patch('/api/admin/promotions/p1').set('Cookie', 'access_token=customer-token').send({ description: 'Không được sửa' }).expect(403);
    expect(prisma.promotion.update).not.toHaveBeenCalled();
  });
  it('admin changes are read by the public detail and turning off hides the program', async () => {
    await request(app.getHttpServer()).patch('/api/admin/promotions/p1').set('Cookie', 'access_token=admin-token').send({ description: 'Nội dung mới', terms: 'Điều kiện mới', voucherId: 'v1' }).expect(200);
    const detail = await request(app.getHttpServer()).get('/api/promotions/p1').expect(200);
    expect(detail.body).toMatchObject({ description: 'Nội dung mới', terms: 'Điều kiện mới', voucher: { code: 'DAYORA10', available: true } });
    await request(app.getHttpServer()).patch('/api/admin/promotions/p1/active').set('Cookie', 'access_token=admin-token').send({ isActive: false }).expect(200);
    await request(app.getHttpServer()).get('/api/promotions/p1').expect(404);
  });
  it('rejects unknown properties and invalid voucher without mutating the row', async () => {
    const before = structuredClone(row);
    await request(app.getHttpServer()).patch('/api/admin/promotions/p1').set('Cookie', 'access_token=admin-token').send({ discount: 99 }).expect(400);
    await request(app.getHttpServer()).patch('/api/admin/promotions/p1').set('Cookie', 'access_token=admin-token').send({ voucherId: 'not-real' }).expect(400);
    expect(row).toEqual(before);
  });
});
