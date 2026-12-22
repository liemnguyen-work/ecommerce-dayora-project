/** Kiểm tra thông tin mã giảm giá được công khai, trạng thái sử dụng và thao tác liên kết hoặc gỡ mã. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PromotionsService } from './promotions.service';
import { AdminPromotionsService } from './admin-promotions.service';
import { PromotionDto } from './admin-promotions.dto';
import type { PrismaService } from '../prisma/prisma.service';

const now = new Date('2026-12-16T03:00:00Z');
/** Tạo mã còn hiệu lực tại mốc thử với một lượt đã dùng để kiểm tra giới hạn và dữ liệu được trả về. */
const coupon = () => ({ code: 'PICNIC10', description: 'Voucher test', percentOff: 10, amountOff: null, maxDiscount: 50000, minOrderValue: 300000, perUserLimit: 1, startsAt: new Date('2026-12-01'), endsAt: new Date('2027-01-01'), isActive: true, usageLimit: 5, _count: { usages: 1 } });
/** Dùng chung bản ghi giả cho hai dịch vụ để thử cả chương trình có mã và chương trình chưa gắn mã. */
function setup(voucher: ReturnType<typeof coupon> | null = coupon()) {
  const row = { id: 'promo', title: 'Mùa picnic', description: 'Nội dung quản trị', terms: 'Điều kiện quản trị', voucher };
  const prisma = { promotion: { findFirst: vi.fn().mockResolvedValue(row), findUnique: vi.fn().mockResolvedValue(row), create: vi.fn().mockImplementation(({ data }) => ({ id: 'new', ...data })), update: vi.fn().mockImplementation(({ data }) => ({ ...row, ...data })) }, voucher: { findUnique: vi.fn().mockResolvedValue({ id: 'v1' }) } };
  return { row, prisma, service: new PromotionsService(prisma as unknown as PrismaService), admin: new AdminPromotionsService(prisma as unknown as PrismaService) };
}
afterEach(() => vi.useRealTimers());
describe('Public promotion detail and admin binding', () => {
  it('reads admin content and only exposes safe voucher conditions', async () => {
    vi.useFakeTimers(); vi.setSystemTime(now); const { service, prisma } = setup();
    const result = await service.detail('promo');
    expect(result).toMatchObject({ description: 'Nội dung quản trị', terms: 'Điều kiện quản trị', voucher: { available: true, code: 'PICNIC10', minOrderValue: 300000, maxDiscount: 50000 } });
    expect(result.voucher).not.toHaveProperty('_count'); expect(result.voucher).not.toHaveProperty('usageLimit');
    expect(prisma.promotion.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'promo', isActive: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] } }));
  });
  it.each(['missing', 'disabled', 'scheduled', 'expired'])('returns 404 when %s is excluded by the public predicate', async () => {
    const { service, prisma } = setup(); prisma.promotion.findFirst.mockResolvedValueOnce(null as never);
    await expect(service.detail('not-public')).rejects.toMatchObject({ status: 404 });
  });
  it.each([
    ['disabled', { isActive: false }], ['future', { startsAt: new Date('2027-02-01') }],
    ['expired', { endsAt: now }], ['exhausted', { _count: { usages: 5 } }],
  ])('keeps %s voucher visible but unavailable', async (_label, patch) => {
    vi.useFakeTimers(); vi.setSystemTime(now); const { service } = setup({ ...coupon(), ...patch });
    expect((await service.detail('promo')).voucher?.available).toBe(false);
  });
  it('supports legacy programs with no voucher and unlimited vouchers', async () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    expect((await setup(null).service.detail('promo')).voucher).toBeNull();
    expect((await setup({ ...coupon(), usageLimit: null as unknown as number }).service.detail('promo')).voucher?.available).toBe(true);
  });
  it('persists the selected voucher and details, permits unlinking', async () => {
    const { admin, prisma } = setup();
    const created = await admin.create({ title: ' Test ', description: ' Chi tiết ', terms: ' Điều kiện ', voucherId: 'v1' });
    expect(created).toMatchObject({ title: 'Test', description: 'Chi tiết', terms: 'Điều kiện', voucherId: 'v1' });
    expect(prisma.voucher.findUnique).toHaveBeenCalledWith({ where: { id: 'v1' }, select: { id: true } });
    const updated = await admin.update('promo', { description: null, terms: null, voucherId: null });
    expect(updated).toMatchObject({ description: null, terms: null, voucherId: null });
  });
  it('rejects unknown voucher without creating or updating a program', async () => {
    const { admin, prisma } = setup(); prisma.voucher.findUnique.mockResolvedValue(null as never);
    await expect(admin.create({ title: 'Program', voucherId: 'missing' })).rejects.toMatchObject({ status: 400 });
    await expect(admin.update('promo', { voucherId: 'missing' })).rejects.toMatchObject({ status: 400 });
    expect(prisma.promotion.create).not.toHaveBeenCalled(); expect(prisma.promotion.update).not.toHaveBeenCalled();
  });
  it('does not clear existing details when a legacy form only edits title', async () => {
    const { admin, prisma } = setup(); await admin.update('promo', { title: 'New' });
    const data = prisma.promotion.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('description'); expect(data).not.toHaveProperty('terms'); expect(data).not.toHaveProperty('voucherId');
  });
  it('enforces content bounds and leaves nullable fields optional', async () => {
    expect(await validate(plainToInstance(PromotionDto, { description: null, terms: null, voucherId: null }))).toHaveLength(0);
    for (const data of [{ description: 'x'.repeat(6001) }, { terms: 'x'.repeat(4001) }, { voucherId: '' }, { voucherId: 42 }]) expect((await validate(plainToInstance(PromotionDto, data))).length).toBeGreaterThan(0);
  });
});
