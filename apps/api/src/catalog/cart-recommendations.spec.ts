/** Kiểm tra cách loại hàng đã có trong giỏ, lọc biến thể còn hàng và xếp tối đa bốn gợi ý khác nhau. */

import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';
import { CartService } from '../cart/cart.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

/** Tạo SKU với tồn thực và số lượng đang giữ để phân biệt còn hàng với hết tồn khả dụng. */
function sku(id: string, stock = 3, reserved = 0) {
  return { id, code: id, price: 89000, salePrice: 79000, stock, reserved, lengthCm: null, widthCm: null, heightCm: null };
}
/** Gắn sản phẩm với nhóm hàng và tình huống để so sánh mức độ phù hợp của từng gợi ý. */
function product(id: string, category = 'other', scenarios: string[] = []) {
  return { id, name: id, slug: id, category: { id: category }, scenarios, skus: [sku(id)], createdAt: new Date(), isFeatured: false };
}
const prisma = { cart: { findUnique: vi.fn() }, product: { findMany: vi.fn() } };
const service = new CatalogService(prisma as unknown as PrismaService);
describe('cart recommendations with mocked Prisma', () => {
  beforeEach(() => { vi.resetAllMocks(); prisma.cart.findUnique.mockResolvedValue({ items: [{ sku: { productId: 'in-cart', product: { categoryId: 'mat', scenarios: ['PICNIC'] } } }] }); });
  it('excludes whole products already in Kit or single lines and queries active products/SKUs', async () => {
    prisma.product.findMany.mockResolvedValue([product('new')]);
    await service.recommendationsForCart('owner');
    expect(prisma.cart.findUnique.mock.calls[0][0].where).toEqual({ userId: 'owner' });
    expect(prisma.product.findMany.mock.calls[0][0]).toMatchObject({ where: { id: { notIn: ['in-cart'] }, status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } } }, select: { skus: { where: { status: 'ACTIVE' } } } });
  });
  it('ranks category plus scenario before one match and stable fallback, maximum four distinct products', async () => {
    prisma.product.findMany.mockResolvedValue([product('fallback'), product('category', 'mat'), product('both', 'mat', ['PICNIC']), product('scenario', 'other', ['PICNIC']), product('fifth')]);
    expect((await service.recommendationsForCart('u')).items.map(p => p.id)).toEqual(['both', 'category', 'scenario', 'fallback']);
    expect(prisma.product.findMany.mock.calls[0][0].orderBy).toEqual([{ isFeatured: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }]);
  });
  it('removes unavailable variants before deciding whether quick add is unambiguous', async () => {
    prisma.product.findMany.mockResolvedValue([{ ...product('one'), skus: [sku('held', 5, 5), sku('free', 5, 2)] }, { ...product('none'), skus: [sku('over-held', 3, 4)] }, { ...product('multi'), skus: [sku('a'), sku('b')] }]);
    const items = (await service.recommendationsForCart('u')).items;
    expect(items.map(p => p.id)).toEqual(['one', 'multi']);
    expect(items[0].skus).toHaveLength(1); expect(items[0].skus[0]).toMatchObject({ id: 'free', availableStock: 3, inStock: true, effectivePrice: 79000 });
    expect(items[0].skus[0]).not.toHaveProperty('reserved'); expect(items[1].skus).toHaveLength(2);
    expect(items[0].minPrice).toBe(79000);
  });
  it('takes four after availability filtering rather than before', async () => {
    prisma.product.findMany.mockResolvedValue([{ ...product('out'), skus: [sku('out', 0)] }, ...['a', 'b', 'c', 'd'].map(id => product(id))]);
    expect((await service.recommendationsForCart('u')).items).toHaveLength(4);
  });
  it('returns empty candidates without modifying a cart', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    expect(await service.recommendationsForCart('u')).toEqual({ items: [] });
  });
  it('handles a user without a cart with stable catalog fallback', async () => {
    prisma.cart.findUnique.mockResolvedValue(null); prisma.product.findMany.mockResolvedValue([product('a')]);
    expect((await service.recommendationsForCart('u')).items[0].id).toBe('a');
  });
  it('propagates a recommendation query failure without making writes', async () => {
    prisma.product.findMany.mockRejectedValue(new Error('database unavailable'));
    await expect(service.recommendationsForCart('u')).rejects.toThrow('database unavailable');
  });
});

describe('recommendation adds reuse cart validation (mock transaction)', () => {
  const tx = { cart: { upsert: vi.fn() }, sku: { findUnique: vi.fn() }, cartItem: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() } };
  const db = { $transaction: vi.fn() };
  const cart = new CartService(db as unknown as PrismaService);
  beforeEach(() => {
    vi.resetAllMocks(); tx.cart.upsert.mockResolvedValue({ id: 'cart' });
    tx.sku.findUnique.mockResolvedValue({ ...sku('s', 5, 2), productId: 'p', status: 'ACTIVE', product: { status: 'ACTIVE' } });
    tx.cartItem.findMany.mockResolvedValue([]); tx.cartItem.findFirst.mockResolvedValue(null);
    db.$transaction.mockImplementation(async callback => callback(tx));
    vi.spyOn(cart, 'get').mockResolvedValue({ items: [], subtotal: 0, warnings: [] });
  });
  it('creates only a SINGLE line with no Kit snapshot/version', async () => {
    await cart.add('u', { items: [{ skuId: 's', quantity: 1 }], onlyIfProductAbsent: true });
    expect(db.$transaction.mock.calls[0][1]).toEqual({ isolationLevel: 'Serializable' });
    expect(tx.cartItem.create).toHaveBeenCalledWith({ data: { cartId: 'cart', skuId: 's', quantity: 1, kitGroupId: 'SINGLE', ruleSetVersion: null } });
    expect(tx.cartItem.update).not.toHaveBeenCalled();
  });
  it('rejects another SKU of an existing product without incrementing or writing', async () => {
    tx.cartItem.findFirst.mockResolvedValue({ id: 'kit-line' });
    await expect(cart.add('u', { items: [{ skuId: 's', quantity: 1 }], onlyIfProductAbsent: true })).rejects.toMatchObject({ status: 409 });
    expect(tx.cartItem.findFirst).toHaveBeenCalledWith({ where: { cartId: 'cart', sku: { productId: 'p' } } });
    expect(tx.cartItem.create).not.toHaveBeenCalled(); expect(tx.cartItem.update).not.toHaveBeenCalled();
  });
  it('checks changed availability at add time', async () => {
    tx.sku.findUnique.mockResolvedValue({ ...sku('s', 5, 5), productId: 'p', status: 'ACTIVE', product: { status: 'ACTIVE' } });
    await expect(cart.add('u', { items: [{ skuId: 's', quantity: 1 }], onlyIfProductAbsent: true })).rejects.toMatchObject({ status: 400 });
    expect(tx.cartItem.create).not.toHaveBeenCalled();
  });
  it.each(['P2034', 'P2002'])('converts %s into conflict without retrying/incrementing', async code => {
    db.$transaction.mockRejectedValue({ code });
    await expect(cart.add('u', { items: [{ skuId: 's', quantity: 1 }], onlyIfProductAbsent: true })).rejects.toMatchObject({ status: 409 });
    expect(db.$transaction).toHaveBeenCalledTimes(1); expect(tx.cartItem.update).not.toHaveBeenCalled();
  });
});
