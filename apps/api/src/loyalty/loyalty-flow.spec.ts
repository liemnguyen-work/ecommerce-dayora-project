/** Đối chiếu tiền hàng, phí giao và số dư điểm từ lúc xem trước đến khi tạo, hủy hoặc giao đơn. */

import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutService } from '../orders/checkout.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AdminOrdersService } from '../admin-orders/admin-orders.service.js';

/** Dữ liệu giả lập riêng cho yêu cầu bổ sung, không ghi dữ liệu QA hoặc làm yếu ca kiểm thử cũ. */
function fixture(price = 300000, points = 3, fee = 20000) {
  const item = { id: 'line', skuId: 'sku', quantity: 1, kitGroupId: 'SINGLE', lineTotal: price, sku: { id: 'sku', code: 'TEST', price, salePrice: null, effectivePrice: price, unit: 'cái', color: 'Xanh', product: { id: 'product', name: 'Sản phẩm thử' } } };
  let balance = points;
  const tx = {
    shippingRate: { findUnique: vi.fn().mockResolvedValue({ fee, freeFromValue: null }) },
    cartItem: { findMany: vi.fn().mockResolvedValue([item]), deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
    user: {
      findUnique: vi.fn(async () => ({ loyaltyPoints: balance })),
      updateMany: vi.fn(async ({ where, data }) => { if (balance < where.loyaltyPoints.gte) return { count: 0 }; balance -= data.loyaltyPoints.decrement; return { count: 1 }; }),
      update: vi.fn(async ({ data }) => { balance += data.loyaltyPoints.increment; return {}; }),
    },
    order: { create: vi.fn(async ({ data }) => ({ ...data, id: 'new-order', paymentStatus: 'UNPAID', items: [{ skuId: 'sku', quantity: 1 }] })), findFirst: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }), update: vi.fn().mockResolvedValue({}) },
    sku: { updateMany: vi.fn().mockResolvedValue({ count: 1 }), update: vi.fn().mockResolvedValue({}) },
    loyaltyEntry: { create: vi.fn().mockResolvedValue({}), createMany: vi.fn().mockResolvedValue({ count: 1 }) },
    voucherUsage: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
    payment: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    orderStatusLog: { create: vi.fn().mockResolvedValue({}) },
    $executeRaw: vi.fn().mockResolvedValue(1),
  };
  const db = { ...tx, $transaction: vi.fn(async (fn: (value: typeof tx) => unknown) => fn(tx)) };
  // Hàm get trả về giỏ một món để đối chiếu điểm khi thay đổi giá hoặc phí giao.
  const orders = new OrdersService(db as never, { get: async () => ({ items: [item], warnings: [] }) } as never);
  const checkout = new CheckoutService(db as never, orders);
  const recipient = { name: 'Khách thử', phone: '0900000000', address: 'Địa chỉ thử', province: 'Hồ Chí Minh', district: 'Phường Bến Nghé' };
  const input = { recipient, expected: [{ skuId: 'sku', unitPrice: price }], pointsToUse: points, expectedTotal: price + fee - points * 1000 };
  // Đọc số dư tại thời điểm gọi để kiểm tra điểm thực tế sau khi tạo đơn.
  return { tx, db, orders, checkout, input, balance: () => balance };
}

describe('Nối điểm thưởng với checkout và giao đơn', () => {
  it('preview tách giảm điểm khỏi phí giao và tính điểm dự kiến sau mọi giảm giá', async () => {
    const f = fixture(); const preview = await f.orders.preview('u', { address: f.input.recipient, pointsToUse: 3 });
    expect(preview).toMatchObject({ subtotal: 300000, pointsUsed: 3, pointsDiscount: 3000, shippingFee: 20000, total: 317000, pointsToEarn: 2 });
  });
  it('tạo đơn mới lưu số điểm đã đổi, điều kiện tích và trừ số dư cùng giao dịch', async () => {
    const f = fixture(); const order = await f.checkout.create('u', f.input);
    expect(order).toMatchObject({ loyaltyEligible: true, pointsUsed: 3, pointsDiscount: 3000, total: 317000 });
    expect(f.balance()).toBe(0); expect(f.tx.loyaltyEntry.create).toHaveBeenCalledWith({ data: { userId: 'u', orderId: 'new-order', kind: 'REDEEM', points: -3 } });
  });
  it('từ chối tổng tiền client bỏ qua phần đổi điểm', async () => {
    const f = fixture(); await expect(f.checkout.create('u', { ...f.input, expectedTotal: 320000 })).rejects.toMatchObject({ status: 409 });
    expect(f.db.$transaction).not.toHaveBeenCalled();
  });
  it('số dư bị đơn khác dùng sau preview phải chặn giao dịch', async () => {
    const f = fixture(); f.tx.user.updateMany.mockResolvedValue({ count: 0 });
    await expect(f.checkout.create('u', f.input)).rejects.toThrow('Số dư điểm');
    expect(f.tx.loyaltyEntry.create).not.toHaveBeenCalled();
  });
  it('đổi hết tiền hàng không xóa phí giao', async () => {
    const f = fixture(300000, 300); const order = await f.checkout.create('u', f.input);
    expect(order.total).toBe(20000); expect(order.paymentStatus).toBe('UNPAID');
  });
  it('đơn tổng 0 xác nhận đã trả tiền và trừ tồn, không chờ SePay 0đ', async () => {
    const f = fixture(300000, 300, 0); const order = await f.checkout.create('u', f.input);
    expect(order).toMatchObject({ total: 0, status: 'CONFIRMED', paymentStatus: 'PAID' });
    expect(f.tx.sku.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { stock: { decrement: 1 }, reserved: { decrement: 1 } } }));
  });
  it('hủy đơn có đổi điểm gọi hoàn điểm trong cùng giao dịch', async () => {
    const f = fixture(); f.tx.order.findFirst.mockResolvedValue({ id: 'new-order', userId: 'u', status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', pointsUsed: 3, items: [{ skuId: 'sku', quantity: 1 }] });
    await f.checkout.cancel('u', 'new-order');
    expect(f.tx.loyaltyEntry.createMany).toHaveBeenCalledWith(expect.objectContaining({ data: [{ userId: 'u', orderId: 'new-order', kind: 'REFUND', points: 3 }], skipDuplicates: true }));
  });
  it('quản trị giao đơn PAID mới mới được tích điểm', async () => {
    const f = fixture(); f.tx.order.findUnique.mockResolvedValue({ id: 'new-order', userId: 'u', status: 'CONFIRMED', paymentStatus: 'PAID', shippingStatus: 'SHIPPING', loyaltyEligible: true, subtotal: 300000, discount: 0, pointsDiscount: 3000, pointsUsed: 3, items: [] });
    const admin = new AdminOrdersService(f.db as never); await admin.update('new-order', { field: 'shippingStatus', to: 'DELIVERED' }, 'admin');
    expect(f.tx.loyaltyEntry.createMany).toHaveBeenCalledWith(expect.objectContaining({ data: [{ userId: 'u', orderId: 'new-order', kind: 'EARN', points: 2 }] }));
  });
});
