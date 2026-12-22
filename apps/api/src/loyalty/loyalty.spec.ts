/** Kiểm tra giới hạn đổi điểm, tranh chấp số dư và việc chỉ cộng hoặc hoàn điểm một lần cho mỗi đơn. */

import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../generated/prisma/client.js';
import { earnPoints, pointDiscount, redeemPoints, refundPoints } from './loyalty.js';

/** Mô phỏng bút toán duy nhất và cập nhật số dư nguyên tử trong cùng giao dịch. */
function fixture(balance = 10) {
  const kinds = new Set<string>();
  const tx = {
    user: {
      updateMany: vi.fn(async ({ where, data }) => { if (balance < where.loyaltyPoints.gte) return { count: 0 }; balance -= data.loyaltyPoints.decrement; return { count: 1 }; }),
      update: vi.fn(async ({ data }) => { balance += data.loyaltyPoints.increment; return {}; }),
    },
    loyaltyEntry: {
      create: vi.fn(async () => ({})),
      createMany: vi.fn(async ({ data }) => { const key = data[0].kind; if (kinds.has(key)) return { count: 0 }; kinds.add(key); return { count: 1 }; }),
    },
  };
  // Đọc số dư mới nhất sau các lần gọi đồng thời hoặc lặp lại.
  return { tx: tx as unknown as Prisma.TransactionClient, raw: tx, balance: () => balance };
}
const order = { id: 'order-new', userId: 'customer-a', pointsUsed: 2, loyaltyEligible: true, subtotal: 350000, discount: 48000, pointsDiscount: 2000, paymentStatus: 'PAID' };

describe('Điểm khách hàng thân thiết', () => {
  it('1 điểm đổi 1000đ, không cho đổi số âm, lẻ, quá số dư hoặc quá tiền hàng', () => {
    expect(pointDiscount(3, 5, 4000)).toBe(3000);
    for (const points of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER]) expect(() => pointDiscount(points, 100, 100000)).toThrow();
    expect(() => pointDiscount(6, 5, 10000)).toThrow('Số dư');
    expect(() => pointDiscount(5, 5, 4999)).toThrow('tiền hàng');
    expect(pointDiscount(5, 5, 5000)).toBe(5000);
  });
  it('hai yêu cầu đổi đồng thời không dùng vượt số dư', async () => {
    const f = fixture(5);
    const result = await Promise.allSettled([redeemPoints(f.tx, 'u', 'o1', 4), redeemPoints(f.tx, 'u', 'o2', 4)]);
    expect(result.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(f.balance()).toBe(1);
    expect(f.raw.loyaltyEntry.create).toHaveBeenCalledOnce();
  });
  it('đổi 0 điểm không tạo bút toán', async () => {
    const f = fixture(); await redeemPoints(f.tx, 'u', 'o', 0); expect(f.raw.user.updateMany).not.toHaveBeenCalled();
  });
  it('hoàn điểm hủy/hết hạn một lần kể cả gọi lặp', async () => {
    const f = fixture(8); await refundPoints(f.tx, order); await refundPoints(f.tx, order);
    expect(f.balance()).toBe(10); expect(f.raw.user.update).toHaveBeenCalledOnce();
  });
  it('cộng 1 điểm mỗi 100000đ sau voucher và đổi điểm, làm tròn xuống và cộng một lần', async () => {
    const f = fixture(0); await earnPoints(f.tx, order); await earnPoints(f.tx, order);
    expect(f.balance()).toBe(3); expect(f.raw.user.update).toHaveBeenCalledOnce();
  });
  it('không tích đơn cũ, chưa trả tiền hoặc tiền thực trả dưới 100000đ', async () => {
    for (const value of [{ ...order, loyaltyEligible: false }, { ...order, paymentStatus: 'UNPAID' }, { ...order, subtotal: 149999 }]) {
      const f = fixture(0); await earnPoints(f.tx, value); expect(f.balance()).toBe(0); expect(f.raw.loyaltyEntry.createMany).not.toHaveBeenCalled();
    }
  });
});
