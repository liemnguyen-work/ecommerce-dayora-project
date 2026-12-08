import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { SepayUnmatchedService } from './sepay-unmatched.service.js';

describe('SePay: lưu giao dịch chưa khớp đơn', () => {
  it('lưu sự kiện trước khi xác nhận', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'event-1' });
    const service = new SepayUnmatchedService({ paymentWebhookEvent: { create } } as unknown as PrismaService);
    await expect(service.record('42', 125000, 'DH123')).resolves.toEqual({ success: true });
    expect(create).toHaveBeenCalledWith({ data: { provider: 'SEPAY', txnNo: '42', amount: 125000, receivedCode: 'DH123', result: 'UNMATCHED' } });
  });
  it('chấp nhận gửi lại sau khi xác nhận sự kiện đã tồn tại', async () => {
    const create = vi.fn().mockRejectedValue({ code: 'P2002' });
    const findUnique = vi.fn().mockResolvedValue({ id: 'event-1' });
    const service = new SepayUnmatchedService({ paymentWebhookEvent: { create, findUnique } } as unknown as PrismaService);
    await expect(service.record('42', 125000, null)).resolves.toEqual({ success: true });
    expect(findUnique).toHaveBeenCalledWith({ where: { provider_txnNo: { provider: 'SEPAY', txnNo: '42' } }, select: { id: true } });
  });
  it('không báo thành công khi lưu lỗi hoặc không tìm thấy sự kiện trùng', async () => {
    const error = new Error('database unavailable');
    const create = vi.fn().mockRejectedValueOnce(error).mockRejectedValueOnce({ code: 'P2002' });
    const findUnique = vi.fn().mockResolvedValue(null);
    const service = new SepayUnmatchedService({ paymentWebhookEvent: { create, findUnique } } as unknown as PrismaService);
    await expect(service.record('42', 125000, null)).rejects.toBe(error);
    await expect(service.record('42', 125000, null)).rejects.toMatchObject({ code: 'P2002' });
  });
});
