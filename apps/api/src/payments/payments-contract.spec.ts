/** Đối chiếu dữ liệu mã QR trả về cho chủ đơn, gồm tài khoản, số tiền, nội dung và thời hạn. */

import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService as MockedPrismaService } from '../prisma/prisma.service.js';
import { PaymentsModule } from './payments.module.js';
import { SepayQrService } from './sepay-qr.service.js';

describe('SePay payment HTTP contract', () => {
  let app: INestApplication;
  const result = { qrUrl: 'https://qr.sepay.vn/img?acc=123', accountNumber: '123', accountName: 'TEST', bank: 'TEST', amount: 10000, content: 'ORDER1', expiresAt: '2026-12-03T00:00:00.000Z' };
  const qr = { create: vi.fn().mockResolvedValue(result) };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [PaymentsModule] })
      .overrideProvider(AuthService).useValue({})
      .overrideProvider(MockedPrismaService).useValue({ $transaction: vi.fn() })
      .overrideProvider(SepayQrService).useValue(qr)
      // Hàm canActivate cấp mã người dùng thử để kiểm tra tham số truyền cho dịch vụ tạo QR.
      .overrideGuard(JwtAuthGuard).useValue({ canActivate: (ctx: { switchToHttp: () => { getRequest: () => { user: { id: string } } } }) => { ctx.switchToHttp().getRequest().user = { id: 'user-1' }; return true; } }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  }, 20000);
  afterAll(async () => { if (app) await app.close(); });
  it('returns the agreed QR fields for the authenticated owner', async () => {
    await request(app.getHttpServer()).post('/api/payments/sepay/order-1').expect(201).expect(result);
    expect(qr.create).toHaveBeenCalledWith('user-1', 'order-1');
  });
});
