/** Đối chiếu tham số trong đường dẫn QR và từ chối yêu cầu sai chủ đơn hoặc đã quá hạn. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SepayQrService } from './sepay-qr.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('SePay QR', () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  it('tạo QR cho chủ đơn, tái sử dụng payment, chặn người khác và đơn hết hạn', async () => {
    vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '123456');
    vi.stubEnv('SEPAY_ACCOUNT_NAME', 'DAYORA TEST');
    vi.stubEnv('SEPAY_BANK', 'VCB');
    const order = { id: 'o1', code: 'DAYORA123', status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', reserveExpiresAt: new Date(Date.now() + 60000), total: 120000 };
    let hasPayment = false;
    const tx = {
      $queryRaw: vi.fn(),
      order: { findFirst: vi.fn(async ({ where }: { where: { userId: string } }) => where.userId === 'owner' ? order : null) },
      payment: { findFirst: vi.fn(async () => hasPayment ? { id: 'p1' } : null), create: vi.fn(async () => { hasPayment = true; return { id: 'p1' }; }) },
    };
    // Dùng lại cùng dữ liệu giao dịch để kiểm tra bản ghi thanh toán đã tạo ở lần gọi trước.
    const prisma = { $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx) };
    const service = new SepayQrService(prisma as unknown as PrismaService);
    const result = await service.create('owner', 'o1');
    expect(result).toMatchObject({ accountNumber: '123456', accountName: 'DAYORA TEST', bank: 'VCB', amount: 120000, content: order.code, expiresAt: order.reserveExpiresAt });
    const url = new URL(result.qrUrl);
    expect(url.origin + url.pathname).toBe('https://qr.sepay.vn/img');
    expect(Object.fromEntries(url.searchParams)).toEqual({ acc: '123456', bank: 'VCB', amount: '120000', des: order.code });
    await service.create('owner', 'o1');
    expect(tx.payment.create).toHaveBeenCalledOnce();
    await expect(service.create('other', 'o1')).rejects.toMatchObject({ status: 404 });
    order.reserveExpiresAt = new Date(Date.now() - 1);
    await expect(service.create('owner', 'o1')).rejects.toMatchObject({ status: 409 });
  });
});
