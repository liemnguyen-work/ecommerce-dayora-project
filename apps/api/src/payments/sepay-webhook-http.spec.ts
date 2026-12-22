/** Kiểm tra mã phản hồi HTTP khi khóa webhook sai, giao dịch chưa khớp đơn hoặc thao tác lưu thất bại. */

import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { SepayWebhookController } from './sepay-webhook.controller.js';
import { SepayWebhookService } from './sepay-webhook.service.js';

describe('SePay webhook HTTP', () => {
  let app: INestApplication;
  const tx = { paymentWebhookEvent: { create: vi.fn().mockResolvedValue({}) }, order: { findMany: vi.fn().mockResolvedValue([]) } };
  const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)), paymentWebhookEvent: { findUnique: vi.fn() } };
  const payload = { id: 123, accountNumber: '123456', transferType: 'in', transferAmount: 100000, content: 'missing-order' };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [SepayWebhookController], providers: [SepayWebhookService, { provide: PrismaService, useValue: prisma }] }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  }, 20000);
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
  afterAll(async () => { await app.close(); });
  it('sai hoặc thiếu khóa trả 401 trước khi ghi', async () => {
    vi.stubEnv('SEPAY_WEBHOOK_KEY', 'test-secret'); vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '123456');
    await request(app.getHttpServer()).post('/api/payments/sepay/webhook').send(payload).expect(401);
    await request(app.getHttpServer()).post('/api/payments/sepay/webhook').set('Authorization', 'Apikey wrong').send(payload).expect(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('không có đơn trả 200 sau lưu; DB lỗi trả 500', async () => {
    vi.stubEnv('SEPAY_WEBHOOK_KEY', 'test-secret'); vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '123456');
    await request(app.getHttpServer()).post('/api/payments/sepay/webhook').set('Authorization', 'Apikey test-secret').send(payload).expect(200).expect({ success: true });
    expect(tx.paymentWebhookEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ result: 'UNMATCHED', txnNo: '123' }) }));
    tx.paymentWebhookEvent.create.mockRejectedValueOnce(new Error('database unavailable'));
    await request(app.getHttpServer()).post('/api/payments/sepay/webhook').set('Authorization', 'Apikey test-secret').send(payload).expect(500);
  });
});
