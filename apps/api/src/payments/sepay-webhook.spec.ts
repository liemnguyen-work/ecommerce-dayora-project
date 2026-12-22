/** Kiểm tra việc đối soát tiền vào, xử lý thông báo lặp và cập nhật tồn kho khi thanh toán đến muộn. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { SepayWebhookService } from './sepay-webhook.service.js';

/** Tạo đơn chờ thanh toán và các truy vấn giả để kiểm tra tác động của từng lần nhận webhook. */
function fixture() {
  const order = { id: 'o1', userId: 'u1', status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', reserveExpiresAt: new Date(Date.now() + 60000), total: 100000, voucherCode: null as string | null, items: [{ skuId: 's1', quantity: 2 }] };
  const tx = {
    $queryRaw: vi.fn(),
    paymentWebhookEvent: { create: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}) },
    order: { findMany: vi.fn().mockResolvedValue([{ id: 'o1' }]), findUnique: vi.fn().mockResolvedValue(order), update: vi.fn().mockResolvedValue({}) },
    orderStatusLog: { create: vi.fn().mockResolvedValue({}) },
    payment: { findFirst: vi.fn().mockResolvedValue({ id: 'p1' }), update: vi.fn().mockResolvedValue({}), updateMany: vi.fn().mockResolvedValue({ count: 1 }), create: vi.fn().mockResolvedValue({}) },
    sku: { updateMany: vi.fn().mockResolvedValue({ count: 1 }), findMany: vi.fn().mockResolvedValue([{ id: 's1', stock: 5, reserved: 0 }]) },
    voucher: { findUnique: vi.fn() },
    voucherUsage: { count: vi.fn().mockResolvedValue(0), deleteMany: vi.fn().mockResolvedValue({ count: 1 }), create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = { $transaction: vi.fn(async (fn: (client: typeof tx) => unknown) => fn(tx)), paymentWebhookEvent: { findUnique: vi.fn() } };
  return { order, tx, prisma, service: new SepayWebhookService(prisma as unknown as PrismaService) };
}
const payload = { id: 123, accountNumber: '123456', transferType: 'in', transferAmount: 100000, code: 'ORDER123', content: 'ORDER123' };
describe('SePay webhook', () => {
  afterEach(() => { vi.unstubAllEnvs(); });
  /** Đặt khóa và số tài khoản thử để đối chiếu yêu cầu với thông tin nhận tiền. */
  function config() { vi.stubEnv('SEPAY_WEBHOOK_KEY', 'test-secret'); vi.stubEnv('SEPAY_ACCOUNT_NUMBER', '123456'); }
  it('keeps manually cancelled orders cancelled when an expired payment receives a late transfer', async () => {
    config(); const { service, tx, order } = fixture(); order.status = 'CANCELLED';
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.payment.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ status: { in: ['UNPAID', 'EXPIRED'] }, txnNo: null }) }));
    expect(tx.payment.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'p1' }, data: expect.objectContaining({ status: 'PAID', txnNo: '123' }) }));
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CANCELLED', paymentStatus: 'PAID' } }));
    expect(tx.sku.updateMany).not.toHaveBeenCalled();
    expect(tx.paymentWebhookEvent.update).toHaveBeenCalledWith(expect.objectContaining({ data: { result: 'REFUND_REQUIRED' } }));
  });
  it('từ chối sai hoặc thiếu khóa trước khi ghi', async () => {
    config(); const { service, prisma } = fixture();
    await expect(service.process(undefined, payload)).rejects.toMatchObject({ status: 401 });
    await expect(service.process('Apikey wrong', payload)).rejects.toMatchObject({ status: 401 });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('tiền vào hợp lệ xác nhận và trừ tồn', async () => {
    config(); const { service, tx } = fixture();
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.sku.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { stock: { decrement: 2 }, reserved: { decrement: 2 } } }));
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CONFIRMED', paymentStatus: 'PAID' } }));
    expect(tx.payment.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ txnNo: '123', status: 'PAID' }) }));
    expect(tx.orderStatusLog.create).toHaveBeenCalled();
  });
  it('sai tiền ghi đối soát, không xác nhận', async () => {
    config(); const { service, tx } = fixture();
    await expect(service.process('Apikey test-secret', { ...payload, transferAmount: 1 })).resolves.toEqual({ success: true });
    expect(tx.order.update).not.toHaveBeenCalled(); expect(tx.sku.updateMany).not.toHaveBeenCalled();
    expect(tx.payment.create).toHaveBeenCalled(); expect(tx.orderStatusLog.create).toHaveBeenCalled();
  });
  it('không tìm thấy đơn ghi UNMATCHED; lỗi lưu không báo thành công', async () => {
    config(); const { service, tx } = fixture(); tx.order.findMany.mockResolvedValue([]);
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.paymentWebhookEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ result: 'UNMATCHED', txnNo: '123' }) }));
    const error = new Error('db error'); tx.paymentWebhookEvent.create.mockRejectedValueOnce(error);
    await expect(service.process('Apikey test-secret', payload)).rejects.toBe(error);
  });
  it('webhook lặp không trừ tồn lần hai', async () => {
    config(); const { service, tx, prisma } = fixture();
    tx.paymentWebhookEvent.create.mockRejectedValue({ code: 'P2002' }); prisma.paymentWebhookEvent.findUnique.mockResolvedValue({ id: 'evt' });
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.sku.updateMany).not.toHaveBeenCalled(); expect(tx.payment.update).not.toHaveBeenCalled();
  });
  it('bỏ qua tiền ra và sai tài khoản', async () => {
    config(); const { service, prisma } = fixture();
    await expect(service.process('Apikey test-secret', { ...payload, transferType: 'out' })).resolves.toEqual({ success: true });
    await expect(service.process('Apikey test-secret', { ...payload, accountNumber: 'other' })).resolves.toEqual({ success: true });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  it('đơn hủy tay giữ CANCELLED và ghi nhận PAID', async () => {
    config(); const { service, tx, order } = fixture(); order.status = 'CANCELLED';
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.sku.updateMany).not.toHaveBeenCalled();
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CANCELLED', paymentStatus: 'PAID' } }));
  });
  it('đơn EXPIRED còn hàng và voucher còn lượt được xác nhận', async () => {
    config(); const { service, tx, order } = fixture(); order.status = 'CANCELLED'; order.paymentStatus = 'EXPIRED'; order.voucherCode = 'SALE';
    tx.voucher.findUnique.mockResolvedValue({ id: 'v1', usageLimit: 10, perUserLimit: 1 });
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.voucherUsage.create).toHaveBeenCalledWith({ data: { voucherId: 'v1', userId: 'u1', orderId: 'o1' } });
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CONFIRMED', paymentStatus: 'PAID' } }));
  });
  it('đơn EXPIRED hết lượt voucher giữ hủy và cần hoàn tiền', async () => {
    config(); const { service, tx, order } = fixture(); order.status = 'CANCELLED'; order.paymentStatus = 'EXPIRED'; order.voucherCode = 'SALE';
    tx.voucher.findUnique.mockResolvedValue({ id: 'v1', usageLimit: 0, perUserLimit: 1 });
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.voucherUsage.create).not.toHaveBeenCalled(); expect(tx.sku.updateMany).not.toHaveBeenCalled();
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CANCELLED', paymentStatus: 'PAID' } }));
  });
  it('thiếu mã đơn lưu UNMATCHED', async () => {
    config(); const { service, tx } = fixture();
    await expect(service.process('Apikey test-secret', { ...payload, code: '', content: '' })).resolves.toEqual({ success: true });
    expect(tx.order.findMany).not.toHaveBeenCalled();
    expect(tx.paymentWebhookEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ result: 'UNMATCHED', receivedCode: null }) }));
  });
  it('nhận mã UUID bị loại dấu gạch trong nội dung', async () => {
    config(); const { service, tx } = fixture();
    await service.process('Apikey test-secret', { ...payload, code: '', content: 'Thanh toan 123e4567e89b12d3a456426614174000' });
    expect(tx.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { code: { in: expect.arrayContaining(['123e4567-e89b-12d3-a456-426614174000']) } } }));
  });
  it('đơn EXPIRED hết hàng giữ hủy và ghi nhận PAID', async () => {
    config(); const { service, tx, order } = fixture(); order.status = 'CANCELLED'; order.paymentStatus = 'EXPIRED';
    tx.sku.findMany.mockResolvedValue([{ id: 's1', stock: 2, reserved: 1 }]);
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.sku.updateMany).not.toHaveBeenCalled();
    expect(tx.order.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'CANCELLED', paymentStatus: 'PAID' } }));
    expect(tx.orderStatusLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ note: expect.stringContaining('hoàn tiền thủ công') }) }));
  });

  it('webhook đến sau hạn trước job hết hạn trả giữ tồn rồi xử lý thanh toán muộn', async () => {
    config(); const { service, tx, order } = fixture(); order.reserveExpiresAt = new Date(Date.now() - 1000);
    await expect(service.process('Apikey test-secret', payload)).resolves.toEqual({ success: true });
    expect(tx.sku.updateMany).toHaveBeenNthCalledWith(1, expect.objectContaining({ data: { reserved: { decrement: 2 } } }));
    expect(tx.voucherUsage.deleteMany).toHaveBeenCalledWith({ where: { orderId: 'o1' } });
    expect(tx.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'EXPIRED' } }));
    expect(tx.order.update).toHaveBeenNthCalledWith(1, expect.objectContaining({ data: { status: 'CANCELLED', paymentStatus: 'EXPIRED' } }));
    expect(tx.order.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: { status: 'CONFIRMED', paymentStatus: 'PAID' } }));
  });
  it('không trả thành công nếu không thể giải phóng tồn quá hạn', async () => {
    config(); const { service, tx, order } = fixture(); order.reserveExpiresAt = new Date(Date.now() - 1000);
    tx.sku.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.process('Apikey test-secret', payload)).rejects.toThrow();
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(tx.payment.update).not.toHaveBeenCalled();
  });

});
