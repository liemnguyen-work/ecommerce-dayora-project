/** Kiểm tra cách đối soát tiền đến sau hạn giữ hàng của đơn đã dùng điểm. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SepayWebhookService } from '../payments/sepay-webhook.service.js';

/** Mô phỏng webhook đã xác thực cho đơn đổi điểm, không gửi giao dịch tới SePay thật. */
function fixture(overdue = false) {
  const order = { id: 'o', userId: 'u', status: overdue ? 'PENDING_PAYMENT' : 'CANCELLED', paymentStatus: overdue ? 'UNPAID' : 'EXPIRED', pointsUsed: 2, reserveExpiresAt: new Date(Date.now() - 60000), total: 198000, voucherCode: null, items: [{ skuId: 's', quantity: 1 }] };
  const tx = {
    $queryRaw: vi.fn(),
    order: { findMany: vi.fn().mockResolvedValue([{ id: 'o' }]), findUnique: vi.fn().mockResolvedValue(order), update: vi.fn().mockResolvedValue({}) },
    paymentWebhookEvent: { create: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}) },
    payment: { create: vi.fn().mockResolvedValue({}), findFirst: vi.fn().mockResolvedValue({ id: 'p' }), update: vi.fn().mockResolvedValue({}), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    sku: { updateMany: vi.fn().mockResolvedValue({ count: 1 }), findMany: vi.fn().mockResolvedValue([{ id: 's', stock: 10, reserved: 0 }]) },
    voucherUsage: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
    loyaltyEntry: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    user: { update: vi.fn().mockResolvedValue({}) },
    orderStatusLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const db = { $transaction: vi.fn(async (fn: (value: typeof tx) => unknown) => fn(tx)) };
  return { tx, service: new SepayWebhookService(db as never) };
}

describe('Thanh toán muộn của đơn đã đổi điểm', () => {
  afterEach(() => vi.unstubAllEnvs());
  const payload = { id: 12345678, accountNumber: 'TEST_ACCOUNT', transferType: 'in', transferAmount: 198000, code: 'TEST-ORDER', content: 'TEST-ORDER' };
  /** Dùng khóa và tài khoản thử trùng với dữ liệu webhook của từng ca. */
  const configure = () => { vi.stubEnv('SEPAY_WEBHOOK_KEY', 'local-test-only'); vi.stubEnv('SEPAY_ACCOUNT_NUMBER', 'TEST_ACCOUNT'); };
  it('đơn hết hạn đã hoàn điểm không tự phục hồi ưu đãi cũ khi tiền đến muộn', async () => {
    configure(); const f = fixture(); await f.service.process('Apikey local-test-only', payload);
    expect(f.tx.order.update).toHaveBeenCalledWith({ where: { id: 'o' }, data: { status: 'CANCELLED', paymentStatus: 'PAID' } });
    expect(f.tx.paymentWebhookEvent.update).toHaveBeenCalledWith(expect.objectContaining({ data: { result: 'REFUND_REQUIRED' } }));
    expect(f.tx.sku.updateMany).not.toHaveBeenCalled();
    expect(f.tx.loyaltyEntry.createMany).not.toHaveBeenCalled();
  });
  it('webhook tự phát hiện quá hạn phải hoàn điểm và tồn trước khi ghi nhận tiền cần đối soát', async () => {
    configure(); const f = fixture(true); await f.service.process('Apikey local-test-only', payload);
    expect(f.tx.loyaltyEntry.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u', orderId: 'o', kind: 'REFUND', points: 2 }], skipDuplicates: true });
    expect(f.tx.user.update).toHaveBeenCalledWith({ where: { id: 'u' }, data: { loyaltyPoints: { increment: 2 } } });
    expect(f.tx.sku.updateMany).toHaveBeenCalledOnce();
    expect(f.tx.sku.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { reserved: { decrement: 1 } } }));
    expect(f.tx.paymentWebhookEvent.update).toHaveBeenCalledWith(expect.objectContaining({ data: { result: 'REFUND_REQUIRED' } }));
  });
});
