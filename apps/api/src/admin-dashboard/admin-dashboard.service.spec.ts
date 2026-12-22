/** Đối chiếu doanh thu đơn đã thanh toán và chưa hủy, sản phẩm bán chạy và số khách theo ngày GMT+7. */

import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prisma = {
  order: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
  user: {
    count: vi.fn(),
  },
};

/** Khởi tạo dịch vụ thống kê với các truy vấn Prisma giả lập để kiểm tra cách tổng hợp số liệu. */
async function getService() {
  const { AdminDashboardService } = await import(
    './admin-dashboard.service.js'
  );

  return new AdminDashboardService(prisma as never);
}

describe('AdminDashboardService - PRJ-P5-BD2-1', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    prisma.order.findMany.mockResolvedValue([]);
    prisma.order.count.mockResolvedValue(0);
    prisma.user.count.mockResolvedValue(0);
  });

  it('từ chối ngày không hợp lệ và khoảng đảo ngược', async () => {
    const service = await getService();

    await expect(
      service.dashboard({ from: '2026-02-30' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.dashboard({ from: '01/12/2026' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.dashboard({
        from: '2026-05-10',
        to: '2026-05-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('doanh thu PAID chưa hủy, top 5 và đủ ngày GMT+7', async () => {
    const items = [10, 8, 6, 4, 2, 1].map((quantity, index) => ({
      skuId: `sku-${index + 1}`,
      productName: `Product ${index + 1}`,
      skuCode: `SKU-${index + 1}`,
      quantity,
      sku: {
        id: `sku-${index + 1}`,
        productId: `product-${index + 1}`,
        product: {
          id: `product-${index + 1}`,
          name: `Product ${index + 1}`,
        },
      },
    }));

    prisma.order.findMany.mockResolvedValue([
      {
        id: 'order-a',
        status: 'COMPLETED',
        paymentStatus: 'PAID',
        shippingStatus: 'DELIVERED',
        total: 500000,
        createdAt: new Date('2026-12-01T16:30:00Z'),
        items,
      },
      {
        id: 'order-b',
        status: 'CANCELLED',
        paymentStatus: 'PAID',
        total: 300000,
        createdAt: new Date('2026-12-02T08:00:00Z'),
        items: [{ ...items[5], quantity: 100 }],
      },
      {
        id: 'order-c',
        status: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        total: 200000,
        createdAt: new Date('2026-12-02T09:00:00Z'),
        items: [{ ...items[5], quantity: 100 }],
      },
      {
        id: 'order-d',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        shippingStatus: 'PREPARING',
        total: 700000,
        createdAt: new Date('2026-12-02T17:30:00Z'),
        items: [],
      },
    ]);

    const service = await getService();

    const result = await service.dashboard({
      from: '2026-12-01',
      to: '2026-12-03',
    });

    expect(result.revenue).toBe(1200000);
    expect(result.orders.total).toBe(4);
    expect(result.topProducts).toHaveLength(5);
    expect(result.revenueByDay).toHaveLength(3);

    expect(
      result.topProducts.map((item) => item.quantity),
    ).toEqual([10, 8, 6, 4, 2]);

    expect(result.revenueByDay).toEqual([
      expect.objectContaining({
        date: '2026-12-01',
        revenue: 500000,
      }),
      expect.objectContaining({
        date: '2026-12-02',
        revenue: 0,
      }),
      expect.objectContaining({
        date: '2026-12-03',
        revenue: 700000,
      }),
    ]);

    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          createdAt: {
            gte: new Date('2026-11-30T17:00:00Z'),
            lt: new Date('2026-12-03T17:00:00Z'),
          },
        }),
      }),
    );
  });
    it('chỉ đếm khách hàng CUSTOMER, không tính ADMIN', async () => {
    prisma.user.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3);

    const service = await getService();

    const result = await service.dashboard({
      from: '2026-12-01',
      to: '2026-12-03',
    });

    expect(prisma.user.count).toHaveBeenNthCalledWith(1, {
      where: {
        role: 'CUSTOMER',
      },
    });

    expect(prisma.user.count).toHaveBeenNthCalledWith(2, {
      where: {
        role: 'CUSTOMER',
        createdAt: {
          gte: new Date('2026-11-30T17:00:00Z'),
          lt: new Date('2026-12-03T17:00:00Z'),
        },
      },
    });

    expect(result.users).toEqual({
      total: 10,
      new: 3,
    });
  });
});
