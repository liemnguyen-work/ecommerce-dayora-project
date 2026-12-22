/** Kiểm tra số tiền dự kiến khi giá bán, vùng giao, biểu phí hoặc điều kiện của mã giảm giá thay đổi. */

import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cart = {
  get: vi.fn(),
};

const prisma = {
  voucher: {
    findUnique: vi.fn(),
  },
  voucherUsage: {
    count: vi.fn(),
  },
  shippingRate: {
    findUnique: vi.fn(),
  },
};

/** Dựng giỏ một món với giá và cảnh báo do từng ca chỉ định. */
function mockCart(price: number, warnings: unknown[] = []) {
  cart.get.mockResolvedValue({
    subtotal: price,
    warnings,
    items: [
      {
        id: 'item-1',
        skuId: 'sku-a',
        quantity: 1,
        sku: {
          id: 'sku-a',
          price,
          salePrice: null,
          effectivePrice: price,
          stock: 10,
          reserved: 0,
          status: 'ACTIVE',
          product: { status: 'ACTIVE' },
        },
        lineTotal: price,
      },
    ],
  });
}

/** Chạy nghiệp vụ xem trước bằng giỏ và dữ liệu giả lập để đối chiếu giá, mức giảm và phí giao. */
async function preview(dto: Record<string, unknown>) {
  // Nạp khi chạy kiểm thử để các ca vẫn được thu thập
  // ngay cả khi OrdersService chưa được tạo.
  let module: typeof import('./orders.service.js');

  try {
    module = await import('./orders.service.js');
  } catch {
    throw new Error('OrdersService chưa được triển khai');
  }

  const service = new module.OrdersService(
    prisma as never,
    cart as never,
  );

  return service.preview('user-a', dto);
}

describe('OrdersService - PRJ-P2-BD2-2', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    prisma.shippingRate.findUnique.mockImplementation(async ({ where }: { where: { zone: string } }) => ({
      zone: where.zone, fee: where.zone === 'HCM_INNER' ? 20000 : where.zone === 'OTHER' ? 40000 : 30000,
      freeFromValue: where.zone === 'OTHER' ? null : 500000,
    }));


    prisma.voucherUsage.count.mockResolvedValue(0);
  });

  it.each([
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: 'Ph\u01b0\u1eddng B\u1ebfn Ngh\u00e9' }, 100000, 'HCM_INNER', 20000],
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: 'X\u00e3 B\u00ecnh Ch\u00e1nh' }, 100000, 'HCM_OUTER', 30000],
    [{ province: 'H\u00e0 N\u1ed9i', district: 'Ph\u01b0\u1eddng C\u1eeda Nam' }, 100000, 'OTHER', 40000],
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: 'Ph\u01b0\u1eddng B\u1ebfn Ngh\u00e9' }, 500000, 'HCM_INNER', 0],
  ])('computes delivery from address and configured rate %#', async (address, subtotal, zone, fee) => {
    mockCart(subtotal);
    const result = await preview({ address });
    expect(result).toMatchObject({ zone, shippingFee: fee, total: subtotal + fee, shippingIsEstimate: false });
    expect(prisma.shippingRate.findUnique).toHaveBeenCalledWith({ where: { zone } });
  });

  it('keeps an estimated fee when the ward is unknown', async () => {
    mockCart(500000);
    const result = await preview({ address: { province: 'H\u1ed3 Ch\u00ed Minh', district: '-' } });
    expect(result).toMatchObject({ zone: null, shippingFee: 30000, shippingIsEstimate: true, total: 530000 });
  });

  it('checks free shipping after the voucher discount', async () => {
    mockCart(500000);
    prisma.voucher.findUnique.mockResolvedValue({ id: 'v1', code: 'SALE10', isActive: true, startsAt: new Date('2020-01-01'), endsAt: new Date('2099-01-01'), usageLimit: 100, perUserLimit: 5, minOrderValue: 0, percentOff: 10, amountOff: null, maxDiscount: null });
    const result = await preview({ voucherCode: 'SALE10', address: { province: 'H\u1ed3 Ch\u00ed Minh', district: 'Ph\u01b0\u1eddng B\u1ebfn Ngh\u00e9' } });
    expect(result).toMatchObject({ shippingFee: 20000, total: 470000 });
  });

  it('uses database changes for delivery charges', async () => {
    mockCart(100000);
    prisma.shippingRate.findUnique.mockResolvedValueOnce({ fee: 17000, freeFromValue: 900000 });
    const result = await preview({ address: { province: 'H\u00e0 N\u1ed9i' } });
    expect(result).toMatchObject({ zone: 'OTHER', shippingFee: 17000, total: 117000 });
  });

  it('reports sale discounts without changing the checkout total', async () => {
    cart.get.mockResolvedValue({
      subtotal: 190000, warnings: [], items: [
        { id: 'a', skuId: 'a', quantity: 2, sku: { price: 100000, salePrice: 70000, effectivePrice: 70000 }, lineTotal: 140000 },
        { id: 'b', skuId: 'b', quantity: 1, sku: { price: 50000, salePrice: null, effectivePrice: 50000 }, lineTotal: 50000 },
        { id: 'c', skuId: 'c', quantity: 1, sku: { price: 10000, salePrice: 0, effectivePrice: 0 }, lineTotal: 0 },
      ],
    });
    const result = await preview({});
    expect(result).toMatchObject({ subtotal: 190000, saleDiscount: 70000, shippingFee: 30000, total: 220000 });
  });

  it('áp dụng mã voucher nhập chữ thường', async () => {
    mockCart(200000);
    prisma.voucher.findUnique.mockResolvedValue({
      id: 'voucher-a', code: 'SALE20', isActive: true,
      startsAt: new Date('2020-01-01'), endsAt: new Date('2099-01-01'),
      usageLimit: 100, perUserLimit: 5, minOrderValue: 0,
      percentOff: 20, amountOff: null, maxDiscount: null,
    });
    const result = await preview({ voucherCode: ' sale20 ' });
    expect(prisma.voucher.findUnique).toHaveBeenCalledWith({ where: { code: 'SALE20' } });
    expect(result.voucher).toMatchObject({ valid: true, code: 'SALE20', discount: 40000 });
  });

  // =====================================================
  // 3 TEST GỐC - ISSUE #332
  // =====================================================

  it('áp trần phần trăm và cảnh báo giá, tồn', async () => {
    mockCart(200000, [
      { skuId: 'sku-a', type: 'INSUFFICIENT_STOCK' },
    ]);

    prisma.voucher.findUnique.mockResolvedValue({
      id: 'voucher-a',
      code: 'SALE20',
      isActive: true,
      startsAt: new Date('2020-01-01'),
      endsAt: new Date('2099-01-01'),
      usageLimit: 100,
      usedCount: 0,
      perUserLimit: 5,
      minOrderValue: 0,
      percentOff: 20,
      amountOff: null,
      maxDiscount: 10000,
    });

    const result = await preview({
      voucherCode: 'SALE20',
      expected: [
        { skuId: 'sku-a', unitPrice: 100000 },
      ],
    });

    expect(cart.get).toHaveBeenCalledWith('user-a');
    expect(result.subtotal).toBe(200000);

    // 20% của 200000 = 40000,
    // nhưng mức giảm tối đa là 10000.
    expect(result.total).toBe(220000);

    expect(result.warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skuId: 'sku-a',
          type: 'PRICE_CHANGED',
          oldPrice: 100000,
          newPrice: 200000,
          message: 'Giá sản phẩm đã thay đổi',
        }),
        expect.objectContaining({
          skuId: 'sku-a',
          type: 'INSUFFICIENT_STOCK',
        }),
      ]),
    );
  });

  it('miễn phí HCM khi đủ 500.000 sau giảm', async () => {
    mockCart(500000);

    const result = await preview({
      address: {
        province: 'Hồ Chí Minh',
        district: 'Phuong Ben Nghe',
      },
    });

    expect(result.subtotal).toBe(500000);
    expect(result.shippingFee).toBe(0);
    expect(result.shippingIsEstimate).toBe(false);
    expect(result.total).toBe(500000);
  });

  it('rejects a voucher before its start date and after the user limit', async () => {
    mockCart(200000);

    const voucher = {
      id: 'voucher-a',
      code: 'SALE20',
      isActive: true,
      startsAt: new Date('2099-01-01'),
      endsAt: new Date('2099-12-31'),
      usageLimit: 100,
      usedCount: 0,
      perUserLimit: 1,
      minOrderValue: 0,
      percentOff: 20,
      amountOff: null,
      maxDiscount: 10000,
    };

    prisma.voucher.findUnique.mockResolvedValue({
      ...voucher,
    });

    const beforeStart = await preview({
      voucherCode: 'SALE20',
    });

    expect(beforeStart.voucher).toEqual(
      expect.objectContaining({
        valid: false,
      }),
    );
    expect(beforeStart.voucher?.reason).toBeTruthy();

    prisma.voucher.findUnique.mockResolvedValue({
      ...voucher,
      startsAt: new Date('2020-01-01'),
      endsAt: new Date('2099-12-31'),
    });

    prisma.voucherUsage.count.mockResolvedValue(1);

    const overLimit = await preview({
      voucherCode: 'SALE20',
    });

    expect(overLimit.voucher).toEqual(
      expect.objectContaining({
        valid: false,
      }),
    );
    expect(overLimit.voucher?.reason).toBeTruthy();
  });

  // =====================================================
  // 4 TEST BỔ SUNG - ISSUE #347
  // =====================================================

  it('tính phí 30000 khi HCM chưa đủ ngưỡng miễn phí', async () => {
    mockCart(499999);

    const result = await preview({
      address: {
        province: 'TP. Hồ Chí Minh',
        district: 'Xa Binh Chanh',
      },
    });

    expect(result.shippingFee).toBe(30000);
    expect(result.shippingIsEstimate).toBe(false);
    expect(result.total).toBe(529999);
  });

  it('ngoài HCM vẫn tính phí 40000 khi đơn trên 500000', async () => {
    mockCart(600000);

    const result = await preview({
      address: {
        province: 'Hà Nội',
      },
    });

    expect(result.shippingFee).toBe(40000);
    expect(result.total).toBe(640000);
  });

  it('chưa có địa chỉ thì phí giao chỉ là tạm tính', async () => {
    mockCart(200000);

    const result = await preview({});

    expect(result.shippingFee).toBe(30000);
    expect(result.shippingIsEstimate).toBe(true);
    expect(result.total).toBe(230000);
  });

  it('voucher không tồn tại không làm giảm tổng tiền', async () => {
    mockCart(200000);
    prisma.voucher.findUnique.mockResolvedValue(null);

    const result = await preview({
      voucherCode: 'NOTFOUND',
    });

    expect(result.voucher).toEqual(
      expect.objectContaining({
        valid: false,
        reason: expect.any(String),
      }),
    );

    expect(result.total).toBe(230000);
  });
  it('preview báo chính xác số tiền còn thiếu của voucher', async () => {
    mockCart(298000);
    prisma.voucher.findUnique.mockResolvedValue({
      id: 'voucher-a', code: 'DAYORA10', isActive: true,
      startsAt: new Date('2020-01-01'), endsAt: new Date('2099-01-01'),
      usageLimit: 100, perUserLimit: 5, minOrderValue: 300000,
      percentOff: 10, amountOff: null, maxDiscount: null,
    });
    const result = await preview({ voucherCode: 'DAYORA10' });
    expect(result.voucher).toMatchObject({
      valid: false, code: 'DAYORA10', minOrder: 300000, missing: 2000,
      error: { code: 'VOUCHER_MINIMUM', minOrder: 300000, missing: 2000 },
      reason: 'Cần thêm 2.000 ₫ để dùng mã DAYORA10',
    });
    expect(result.subtotal).toBe(298000);
  });
});
