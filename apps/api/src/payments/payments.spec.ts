/** Kiểm tra quyền tạo QR và bảo đảm máy chủ phân biệt đường dẫn webhook với đường dẫn theo mã đơn. */

import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService as MockedPrismaService } from '../prisma/prisma.service.js';
import { PaymentsModule } from './payments.module.js';

describe('Payments module routes', () => {
  let app: INestApplication;
  const prisma = { $transaction: vi.fn() };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [PaymentsModule] })
      .overrideProvider(AuthService).useValue({})
      .overrideProvider(MockedPrismaService).useValue({ $transaction: vi.fn() })
      .overrideProvider(PrismaService).useValue(prisma).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  }, 20000);
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
  afterAll(async () => { if (app) await app.close(); });
  it('requires a signed-in user to create a QR', async () => {
    await request(app.getHttpServer()).post('/api/payments/sepay/order-1').expect(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('routes webhook before the order-id route and checks its API key', async () => {
    vi.stubEnv('SEPAY_WEBHOOK_KEY', 'test-key');
    await request(app.getHttpServer()).post('/api/payments/sepay/webhook').send({}).expect(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
