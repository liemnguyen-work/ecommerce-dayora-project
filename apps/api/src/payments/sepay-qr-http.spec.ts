/** Kiểm tra API tạo QR theo chủ đơn, hạn giữ hàng và cấu hình SePay, kể cả khi yêu cầu được gửi lại. */

import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth.service.js';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SepayQrController } from './sepay-qr.controller.js';
import { SepayQrService } from './sepay-qr.service.js';

describe('POST /api/payments/sepay/:orderId', () => {
  let app: INestApplication;
  const order = { id: 'o1', code: 'ORDER123', status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', reserveExpiresAt: new Date(Date.now() + 60000), total: 120000 };
  let payment: { id: string } | null = null;
  const tx = {
    $queryRaw: vi.fn(),
    order: { findFirst: vi.fn(async ({ where }: { where: { userId: string } }) => where.userId === 'owner' ? order : null) },
    payment: { findFirst: vi.fn(async () => payment), create: vi.fn(async () => { payment = { id: 'p1' }; return payment; }) },
  };
  const auth = { verifyToken: vi.fn((token: string) => token), getUser: vi.fn(async (id: string) => ({ id, role: 'CUSTOMER', isActive: true })) };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [SepayQrController], providers: [SepayQrService, JwtAuthGuard,
      { provide: AuthService, useValue: auth },
      // Chạy giao dịch trên dữ liệu giả để kiểm tra hai lần yêu cầu QR chỉ tạo một bản ghi thanh toán.
      { provide: PrismaService, useValue: { $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx) } },
    ] }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  }, 20000);
  afterEach(() => { vi.unstubAllEnvs(); payment = null; tx.payment.create.mockClear(); order.status = 'PENDING_PAYMENT'; order.paymentStatus = 'UNPAID'; order.reserveExpiresAt = new Date(Date.now() + 60000); });
  afterAll(async () => { await app.close(); });
  it('yêu cầu đăng nhập, đúng chủ đơn, tái sử dụng payment và từ chối đơn không hợp lệ', async () => {
    vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '123456'); vi.stubEnv('SEPAY_ACCOUNT_NAME', 'TEST'); vi.stubEnv('SEPAY_BANK', 'VCB');
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').expect(401);
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=other').expect(404);
    const result = await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(201);
    expect(result.body).toMatchObject({ accountNumber: '123456', accountName: 'TEST', bank: 'VCB', amount: 120000, content: 'ORDER123', expiresAt: order.reserveExpiresAt.toISOString() });
    const url = new URL(result.body.qrUrl as string);
    expect(Object.fromEntries(url.searchParams)).toEqual({ acc: '123456', bank: 'VCB', amount: '120000', des: 'ORDER123' });
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(201);
    expect(tx.payment.create).toHaveBeenCalledOnce();
    order.status = 'CANCELLED';
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(409);
    order.status = 'PENDING_PAYMENT'; order.paymentStatus = 'PAID';
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(409);
    order.paymentStatus = 'UNPAID'; order.reserveExpiresAt = new Date(Date.now() - 1);
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(409);
  });
  it('thiếu cấu hình trả 503', async () => {
    vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '');
    await request(app.getHttpServer()).post('/api/payments/sepay/o1').set('Cookie', 'access_token=owner').expect(503);
  });
});
