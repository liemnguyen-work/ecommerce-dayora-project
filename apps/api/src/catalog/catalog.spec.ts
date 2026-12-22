/** Kiểm tra truy vấn danh mục, cách xếp sản phẩm bán chạy và dữ liệu công khai của từng biến thể. */

import 'reflect-metadata';
import { BadRequestException, NotFoundException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CatalogQueryPipe } from './catalog-query.pipe.js';
import { CatalogService } from './catalog.service.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogModule } from './catalog.module.js';

// Thay PrismaService trong kiểm thử mô-đun, không mở kết nối cơ sở dữ liệu.
vi.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

/** Tạo biến thể mặc định để từng ca thay riêng giá, tồn hoặc kích thước cần kiểm tra. */
function sku(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sku-1', code: 'SKU-1', color: 'green', price: 100000,
    salePrice: null, stock: 10, reserved: 3, unit: 'cái', unitQty: 1,
    lengthCm: 200, widthCm: 150, heightCm: 100, volumeMl: null,
    capacityPeople: 4, useType: 'shared', imageUrl: null, imageSource: null,
    ...overrides,
  };
}

/** Dựng sản phẩm kèm biến thể mẫu cho cả danh sách và trang chi tiết. */
function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-1', slug: 'leu-cam-trai', name: 'Lều cắm trại',
    description: 'Lều dùng ngoài trời', guide: 'Dựng lều', material: 'vải',
    scenarios: ['PICNIC'], isFeatured: false,
    category: { id: 'category-1', code: 'LEU', name: 'Lều' },
    skus: [sku()],
        createdAt: new Date('2026-11-01T00:00:00.000Z'),
    ...overrides,
  };
}
/** Thay các truy vấn sản phẩm, nhóm hàng và thống kê bán hàng bằng dữ liệu có thể kiểm soát. */
function setup() {
  const prisma = {
    product: { findMany: vi.fn(), findFirst: vi.fn() },
    category: { findMany: vi.fn() },
    orderItem: { groupBy: vi.fn() },
    sku: { findMany: vi.fn() },
  };

  prisma.orderItem.groupBy.mockResolvedValue([]);
  prisma.sku.findMany.mockResolvedValue([]);

  return {
    prisma,
    service: new CatalogService(
      prisma as unknown as PrismaService,
    ),
  };
}
describe('CatalogQueryPipe', () => {
  it('accepts bestseller sort and product limit', () => {
    const pipe = new CatalogQueryPipe();

    expect(
      pipe.transform({
        sort: 'bestseller',
        limit: '8',
      }),
    ).toEqual({
      sort: 'bestseller',
      limit: 8,
    });
  });

  it('rejects invalid product limits', () => {
    const pipe = new CatalogQueryPipe();

    for (const limit of [
      '0',
      '-1',
      '1.5',
      'abc',
      '101',
      '',
      ['8', '10'],
    ]) {
      expect(() =>
        pipe.transform({
          sort: 'bestseller',
          limit,
        }),
      ).toThrow(BadRequestException);
    }
  });
  it('nhận query mặc định và chuyển query hợp lệ thành kiểu dữ liệu rõ ràng', () => {
    const pipe = new CatalogQueryPipe();
    expect(pipe.transform({})).toEqual({});
    expect(pipe.transform({
      minPrice: '50000', scenario: 'PICNIC', size: '200x150',
    })).toEqual({ minPrice: 50000, scenario: 'PICNIC', size: [200, 150] });
  });

  it('giữ query để pipe riêng kiểm tra dưới ValidationPipe toàn cục', async () => {
    const validation = new ValidationPipe({
      transform: true, whitelist: true, forbidNonWhitelisted: true,
    });
    const pipe = new CatalogQueryPipe();
    const cases = [
      { scenario: 'XYZ' },
      { minPrice: '10abc' },
      { minPrice: '100', maxPrice: '50' },
      { unknown: 'value' },
      { minPrice: ['10', '20'] },
    ];
    for (const raw of cases) {
      const passed = await validation.transform(raw, { type: 'query', metatype: Object });
      expect(() => pipe.transform(passed)).toThrow(BadRequestException);
    }
  });
});

describe('CatalogService', () => {
  it('serializes real Prisma Decimal dimensions as numbers in all public catalog responses', async () => {
    const { service, prisma } = setup();

    const item = product({
      skus: [
        sku({
          lengthCm: new Prisma.Decimal('140'),
          widthCm: new Prisma.Decimal('12.5'),
          heightCm: new Prisma.Decimal('3.5'),
        }),
        sku({
          id: 'sku-null',
          lengthCm: null,
          widthCm: null,
          heightCm: null,
        }),
      ],
    });

    prisma.product.findFirst.mockResolvedValue(item);
    prisma.product.findMany.mockResolvedValue([item]);

    const list = JSON.parse(
      JSON.stringify(await service.list({})),
    );

    const bestseller = JSON.parse(
      JSON.stringify(
        await service.list({
          sort: 'bestseller',
          limit: 8,
        }),
      ),
    );

    const detail = JSON.parse(
      JSON.stringify(
        await service.detail('leu-cam-trai'),
      ),
    );

    const responses = [
      list.items[0].skus,
      bestseller.items[0].skus,
      detail.skus,
      detail.related[0].skus,
    ];

    for (const skus of responses) {
      expect(skus[0]).toMatchObject({
        lengthCm: 140,
        widthCm: 12.5,
        heightCm: 3.5,
        effectivePrice: 100000,
        availableStock: 7,
        inStock: true,
      });

      expect(typeof skus[0].lengthCm).toBe('number');
      expect(typeof skus[0].widthCm).toBe('number');
      expect(typeof skus[0].heightCm).toBe('number');

      expect(skus[0]).not.toHaveProperty('stock');
      expect(skus[0]).not.toHaveProperty('reserved');

      expect(skus[1]).toMatchObject({
        lengthCm: null,
        widthCm: null,
        heightCm: null,
      });
    }
  });
  it('returns numeric dimensions consistently for list and detail', async () => {
    const { service, prisma } = setup();
    /** Mô phỏng hai cách Decimal trả chuỗi để kiểm tra API luôn chuyển kích thước thành số. */
    const decimal = (n: string) => ({ toString: () => n, toJSON: () => n });
    const item = product({ skus: [sku({ lengthCm: decimal('12.5'), widthCm: null, heightCm: decimal('3.5') })] });
    prisma.product.findFirst.mockResolvedValue(item);
    prisma.product.findMany.mockResolvedValue([item]);
    const list = JSON.parse(JSON.stringify(await service.list({}))) as { items: Array<{ skus: Array<Record<string, unknown>> }> };
    const detail = JSON.parse(JSON.stringify(await service.detail('leu-cam-trai'))) as { skus: Array<Record<string, unknown>>; related: Array<{ skus: Array<Record<string, unknown>> }> };
    for (const result of [list.items[0].skus[0], detail.skus[0], detail.related[0].skus[0]]) {
      expect(result).toMatchObject({ lengthCm: 12.5, widthCm: null, heightCm: 3.5 });
    }
  });


  it('falls back to featured, newest and id when no valid sales exist', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'normal-new',
        name: 'A',
        isFeatured: false,
        createdAt: new Date('2026-12-10T00:00:00Z'),
      }),
      product({
        id: 'featured-old',
        name: 'A',
        isFeatured: true,
        createdAt: new Date('2026-11-01T00:00:00Z'),
      }),
      product({
        id: 'featured-new-b',
        name: 'A',
        isFeatured: true,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }),
      product({
        id: 'featured-new-a',
        name: 'Z',
        isFeatured: true,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([]);

    const result = await service.list({
      sort: 'bestseller',
      limit: 8,
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'featured-new-a',
      'featured-new-b',
      'featured-old',
      'normal-new',
    ]);

    expect(result.total).toBe(4);
  });

  it('uses id ASC for products sharing the migration timestamp', async () => {
    const { service, prisma } = setup();

    const migrationTime =
      new Date('2026-12-11T01:00:00Z');

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'product-c',
        name: 'A',
        isFeatured: true,
        createdAt: migrationTime,
      }),
      product({
        id: 'product-a',
        name: 'Z',
        isFeatured: true,
        createdAt: migrationTime,
      }),
      product({
        id: 'product-b',
        name: 'M',
        isFeatured: true,
        createdAt: migrationTime,
      }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([]);

    const result = await service.list({
      sort: 'bestseller',
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'product-a',
      'product-b',
      'product-c',
    ]);
  });

  it('uses featured, createdAt and id when positive sales are equal', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'normal-new',
        isFeatured: false,
        createdAt: new Date('2026-12-10T00:00:00Z'),
      }),
      product({
        id: 'featured-old',
        isFeatured: true,
        createdAt: new Date('2026-11-01T00:00:00Z'),
      }),
      product({
        id: 'featured-new-b',
        isFeatured: true,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }),
      product({
        id: 'featured-new-a',
        isFeatured: true,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }),
    ]);

    const ids = [
      'normal-new',
      'featured-old',
      'featured-new-b',
      'featured-new-a',
    ];

    prisma.orderItem.groupBy.mockResolvedValue(
      ids.map((id) => ({
        skuId: `sku-${id}`,
        _sum: { quantity: 10 },
      })),
    );

    prisma.sku.findMany.mockResolvedValue(
      ids.map((id) => ({
        id: `sku-${id}`,
        productId: id,
      })),
    );

    const result = await service.list({
      sort: 'bestseller',
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'featured-new-a',
      'featured-new-b',
      'featured-old',
      'normal-new',
    ]);
  });

  it('prioritizes actual sales over featured status and creation date', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'featured-new',
        isFeatured: true,
        createdAt: new Date('2026-12-10T00:00:00Z'),
      }),
      product({
        id: 'normal-old',
        isFeatured: false,
        createdAt: new Date('2026-11-01T00:00:00Z'),
      }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([
      {
        skuId: 'sku-featured-new',
        _sum: { quantity: 5 },
      },
      {
        skuId: 'sku-normal-old',
        _sum: { quantity: 20 },
      },
    ]);

    prisma.sku.findMany.mockResolvedValue([
      {
        id: 'sku-featured-new',
        productId: 'featured-new',
      },
      {
        id: 'sku-normal-old',
        productId: 'normal-old',
      },
    ]);

    const result = await service.list({
      sort: 'bestseller',
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'normal-old',
      'featured-new',
    ]);
  });

  it('returns createdAt in public catalog items', async () => {
    const { service, prisma } = setup();

    const createdAt =
      new Date('2026-12-05T08:30:00Z');

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'product-a',
        createdAt,
      }),
    ]);

    const result = await service.list({
      sort: 'bestseller',
    });

    expect(result.items[0].createdAt)
      .toEqual(createdAt);

    expect(
      prisma.product.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          createdAt: true,
        }),
      }),
    );
  });
  it('ranks bestselling products by total quantity across SKUs', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({ id: 'b', name: 'B' }),
      product({ id: 'a', name: 'A' }),
      product({ id: 'c', name: 'C' }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([
      { skuId: 'sku-a1', _sum: { quantity: 5 } },
      { skuId: 'sku-a2', _sum: { quantity: 10 } },
      { skuId: 'sku-b1', _sum: { quantity: 12 } },
    ]);

    prisma.sku.findMany.mockResolvedValue([
      { id: 'sku-a1', productId: 'a' },
      { id: 'sku-a2', productId: 'a' },
      { id: 'sku-b1', productId: 'b' },
    ]);

    const result = await service.list({
      sort: 'bestseller',
      limit: 8,
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual(['a', 'b', 'c']);

    expect(result.total).toBe(3);

    expect(result.items[0]).not.toHaveProperty(
      'soldQuantity',
    );
  });

  it('D10 counts only paid non-cancelled orders from the last 30 days', async () => {
    const { service, prisma } = setup();

    vi.useFakeTimers();

    try {
      const now = new Date('2026-12-10T10:00:00Z');
      vi.setSystemTime(now);

      prisma.product.findMany.mockResolvedValue([
        product({ id: 'a' }),
      ]);

      await service.list({
        sort: 'bestseller',
        limit: 8,
      });

      expect(
        prisma.orderItem.groupBy,
      ).toHaveBeenCalledWith({
        by: ['skuId'],
        where: {
          order: {
            paymentStatus: 'PAID',
            status: { not: 'CANCELLED' },
            createdAt: {
              gte: new Date('2026-11-10T10:00:00Z'),
              lte: now,
            },
          },
          sku: {
            productId: { in: ['a'] },
          },
        },
        _sum: {
          quantity: true,
        },
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses featured products first when there are no qualifying sales', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'normal',
        name: 'A',
        isFeatured: false,
      }),
      product({
        id: 'featured-b',
        name: 'B',
        isFeatured: true,
      }),
      product({
        id: 'featured-a',
        name: 'A',
        isFeatured: true,
      }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([]);

    const result = await service.list({
      sort: 'bestseller',
      limit: 8,
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'featured-a',
      'featured-b',
      'normal',
    ]);
  });

  it('applies limit after bestseller ranking', async () => {
    const { service, prisma } = setup();

    const products = Array.from(
      { length: 10 },
      (_, index) =>
        product({
          id: `p${index + 1}`,
          name: `Product ${index + 1}`,
        }),
    );

    prisma.product.findMany.mockResolvedValue(products);

    prisma.orderItem.groupBy.mockResolvedValue(
      products.map((item, index) => ({
        skuId: `s${index + 1}`,
        _sum: { quantity: index + 1 },
      })),
    );

    prisma.sku.findMany.mockResolvedValue(
      products.map((item, index) => ({
        id: `s${index + 1}`,
        productId: item.id,
      })),
    );

    const result = await service.list({
      sort: 'bestseller',
      limit: 8,
    });

    expect(result.items).toHaveLength(8);
    expect(result.total).toBe(10);

    expect(
      result.items.map((item) => item.id),
    ).toEqual([
      'p10',
      'p9',
      'p8',
      'p7',
      'p6',
      'p5',
      'p4',
      'p3',
    ]);
  });

  it('uses stable bestseller ordering for equal sales', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({ id: 'b', name: 'Same' }),
      product({ id: 'a', name: 'Same' }),
    ]);

    prisma.orderItem.groupBy.mockResolvedValue([
      { skuId: 'sku-b', _sum: { quantity: 10 } },
      { skuId: 'sku-a', _sum: { quantity: 10 } },
    ]);

    prisma.sku.findMany.mockResolvedValue([
      { id: 'sku-b', productId: 'b' },
      { id: 'sku-a', productId: 'a' },
    ]);

    const result = await service.list({
      sort: 'bestseller',
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual(['a', 'b']);
  });

  it('preserves catalog filters when ranking bestsellers', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'eligible',
        skus: [sku({ price: 100000 })],
      }),
      product({
        id: 'expensive',
        skus: [sku({ price: 500000 })],
      }),
      product({
        id: 'no-active-sku',
        skus: [],
      }),
    ]);

    const result = await service.list({
      sort: 'bestseller',
      category: 'LEU',
      maxPrice: 200000,
      limit: 8,
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual(['eligible']);

    expect(
      prisma.product.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'ACTIVE',
          category: { code: 'LEU' },
          skus: {
            some: { status: 'ACTIVE' },
          },
        }),
      }),
    );

    expect(
      prisma.orderItem.groupBy,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sku: {
            productId: { in: ['eligible'] },
          },
        }),
      }),
    );
  });

  it('keeps existing price sorting without querying order items', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([
      product({
        id: 'a',
        skus: [sku({ price: 100000 })],
      }),
      product({
        id: 'b',
        skus: [sku({ price: 200000 })],
      }),
    ]);

    const result = await service.list({
      sort: 'price_desc',
      limit: 1,
    });

    expect(
      result.items.map((item) => item.id),
    ).toEqual(['b']);

    expect(result.total).toBe(2);

    expect(
      prisma.orderItem.groupBy,
    ).not.toHaveBeenCalled();
  });

  it('does not aggregate sales when no products match', async () => {
    const { service, prisma } = setup();

    prisma.product.findMany.mockResolvedValue([]);

    await expect(
      service.list({
        sort: 'bestseller',
        limit: 8,
      }),
    ).resolves.toEqual({
      items: [],
      total: 0,
    });

    expect(
      prisma.orderItem.groupBy,
    ).not.toHaveBeenCalled();
  });
  it('filters size per SKU and excludes missing dimensions', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([product({ skus: [sku({ id: 'ok', lengthCm: 220, widthCm: 160 }), sku({ id: 'small', lengthCm: 190 }), sku({ id: 'missing', widthCm: null })] })]);
    const result = await service.list({ size: [200, 150] });
    expect(result.items[0].skus.map((item) => item.id)).toEqual(['ok']);
  });

  it('sorts descending by price and uses stable IDs for ties', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([product({ id: 'b', skus: [sku({ price: 200 })] }), product({ id: 'a', skus: [sku({ price: 200 })] }), product({ id: 'c', skus: [sku({ price: 100 })] })]);
    const result = await service.list({ sort: 'price_desc' });
    expect(result.items.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });
  it('passes SQL-looking search text as a Prisma filter value', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([]);
    const search = "'; DROP TABLE";
    await service.list({ q: search });
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        OR: expect.arrayContaining([
          expect.objectContaining({ name: expect.objectContaining({ contains: search }) }),
          expect.objectContaining({ description: expect.objectContaining({ contains: search }) }),
        ]),
      }),
    }));
  });

  it('gửi bộ lọc từ khóa, nhóm, tình huống, chất liệu và điều kiện ACTIVE cho Prisma', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([]);
    await service.list({ q: 'lều', category: 'LEU', scenario: 'PICNIC', material: 'vải' });
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        status: 'ACTIVE',
        skus: { some: { status: 'ACTIVE' } },
        category: expect.objectContaining({ code: 'LEU' }),
        scenarios: { has: 'PICNIC' },
        material: expect.objectContaining({ contains: 'vải', mode: 'insensitive' }),
      }),
      select: expect.objectContaining({
        skus: expect.objectContaining({ where: { status: 'ACTIVE' } }),
      }),
    }));
  });

  it('không ghép giá của SKU nhỏ với sức chứa hoặc kích thước của SKU lớn', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([product({
      skus: [
        sku({ id: 'small', price: 500000, capacityPeople: 2, lengthCm: 100, widthCm: 100 }),
        sku({ id: 'large', price: 1200000, capacityPeople: 4, lengthCm: 200, widthCm: 150 }),
      ],
    })]);
    const result = await service.list({ maxPrice: 700000, capacity: 4 });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  // Ca bổ sung: task yêu cầu sản phẩm phải còn SKU hoạt động.
  it('không hiển thị sản phẩm không có SKU đang hoạt động', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([product({ skus: [] })]);
    const result = await service.list({});
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('dùng giá giảm (kể cả 0) để lọc và sắp xếp theo SKU khớp', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([
      product({ id: 'free', skus: [sku({ price: 50000, salePrice: 0 })] }),
      product({ id: 'paid', skus: [sku({ price: 100000, salePrice: null })] }),
    ]);
    const result = await service.list({ maxPrice: 0, sort: 'price_asc' });
    expect(result.items.map((item) => item.id)).toEqual(['free']);
    expect(result.items[0].minPrice).toBe(0);
  });

  it('sắp xếp theo giá nhỏ nhất của các biến thể khớp, xử lý giá bằng nhau ổn định', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([
      product({ id: 'b', skus: [sku({ price: 400000, capacityPeople: 2 }), sku({ price: 900000, capacityPeople: 4 })] }),
      product({ id: 'a', skus: [sku({ price: 900000, capacityPeople: 4 })] }),
      product({ id: 'c', skus: [sku({ price: 800000, capacityPeople: 4 })] }),
    ]);
    const result = await service.list({ capacity: 4, sort: 'price_asc' });
    expect(result.items.map((item) => item.id)).toEqual(['c', 'a', 'b']);
    expect(result.items.map((item) => item.minPrice)).toEqual([800000, 900000, 900000]);
  });

  it('chi tiết trả thông số, tồn khả dụng theo biến thể và sản phẩm liên quan cùng nhóm', async () => {
    const { service, prisma } = setup();
    prisma.product.findFirst.mockResolvedValue(product({
      skus: [sku({ stock: 10, reserved: 3 }), sku({ id: 'sku-2', stock: 1, reserved: 3 })],
    }));
    prisma.product.findMany.mockResolvedValue([]);
    const result = await service.detail('leu-cam-trai');
    expect(result.skus[0]).toEqual(expect.objectContaining({ availableStock: 7, inStock: true }));
    expect(result.skus[1]).toEqual(expect.objectContaining({ availableStock: 0, inStock: false }));
    expect(result.skus[0]).not.toHaveProperty('stock');
    expect(result.skus[0]).not.toHaveProperty('reserved');
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ categoryId: 'category-1', id: { not: 'product-1' } }),
      take: 4,
    }));
  });

  it('slug không tồn tại hoặc đã ẩn trả 404, không truy vấn hàng liên quan', async () => {
    const { service, prisma } = setup();
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.detail('khong-ton-tai')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.product.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        slug: 'khong-ton-tai', status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } },
      }),
    }));
    expect(prisma.product.findMany).not.toHaveBeenCalled();
  });

  // Ca bổ sung: slug sai phải bị từ chối trước khi truy vấn.
  it('từ chối slug sai định dạng trước khi truy vấn database', async () => {
    const { service, prisma } = setup();
    for (const slug of ['Leu 4 nguoi', 'leu--4', 'a'.repeat(201)]) {
      await expect(service.detail(slug)).rejects.toBeInstanceOf(NotFoundException);
    }
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
    expect(prisma.product.findMany).not.toHaveBeenCalled();
  });

  it('nhóm hàng chỉ chứa sản phẩm và SKU hoạt động, không trả quan hệ nội bộ', async () => {
    const { service, prisma } = setup();
    const categories = [{ id: 'category-1', code: 'LEU', name: 'Lều' }];
    prisma.category.findMany.mockResolvedValue(categories);
    await expect(service.categories()).resolves.toEqual(categories);
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      where: { products: { some: { status: 'ACTIVE', skus: { some: { status: 'ACTIVE' } } } } },
      select: { id: true, code: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    });
  });
});

describe('CatalogModule', () => {

  it('GET /api/products supports bestseller and limit over HTTP', async () => {
    const { Test } = await import('@nestjs/testing');
    const { PrismaService: Prisma } = await import(
      '../prisma/prisma.service.js'
    );
    const { default: request } = await import('supertest');

    const prisma = {
      product: {
        findMany: vi.fn().mockResolvedValue([
          product({ id: 'a' }),
          product({ id: 'b' }),
        ]),
        findFirst: vi.fn(),
      },
      category: {
        findMany: vi.fn(),
      },
      orderItem: {
        groupBy: vi.fn().mockResolvedValue([
          {
            skuId: 'sku-b',
            _sum: { quantity: 20 },
          },
          {
            skuId: 'sku-a',
            _sum: { quantity: 10 },
          },
        ]),
      },
      sku: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'sku-a', productId: 'a' },
          { id: 'sku-b', productId: 'b' },
        ]),
      },
    };

    const module = await Test.createTestingModule({
      imports: [CatalogModule],
    })
      .overrideProvider(Prisma)
      .useValue(prisma)
      .compile();

    const app = module.createNestApplication();

    app.setGlobalPrefix('api');

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    try {
      const response = await request(
        app.getHttpServer(),
      )
        .get('/api/products?sort=bestseller&limit=1')
        .expect(200);

      expect(response.body.total).toBe(2);
      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].id).toBe('b');

      await request(app.getHttpServer())
        .get('/api/products?sort=bestseller&limit=0')
        .expect(400);
    } finally {
      await app.close();
    }
  });
  it('validates catalog routes over HTTP with Prisma mocked', async () => {
    const { Test } = await import('@nestjs/testing');
    const { PrismaService: Prisma } = await import('../prisma/prisma.service.js');
    const { default: request } = await import('supertest');
    const prisma = { product: { findMany: vi.fn(), findFirst: vi.fn().mockResolvedValue(null) }, category: { findMany: vi.fn().mockResolvedValue([]) } };
    const module = await Test.createTestingModule({ imports: [CatalogModule] }).overrideProvider(Prisma).useValue(prisma).compile();
    const app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    try {
      await request(app.getHttpServer()).get('/api/products?minPrice=abc').expect(400);
      await request(app.getHttpServer()).get('/api/products/khong-co').expect(404);
      await request(app.getHttpServer()).get('/api/categories').expect(200);
    } finally { await app.close(); }
  });
  it('module khởi tạo được với Prisma mock và controller chuyển đúng tham số', async () => {
    const app = await NestFactory.createApplicationContext(CatalogModule, {
      logger: false,
      abortOnError: false,
    });
    try {
      const controller = app.get(CatalogController);
      const service = app.get(CatalogService);
      const list = vi.spyOn(service, 'list').mockResolvedValue({ items: [], total: 0 });
      const detail = vi.spyOn(service, 'detail').mockRejectedValue(new NotFoundException());
      const categories = vi.spyOn(service, 'categories').mockResolvedValue([]);
      await controller.list({ category: 'LEU' });
      await expect(controller.detail('leu-cam-trai')).rejects.toBeInstanceOf(NotFoundException);
      await controller.categories();
      expect(list).toHaveBeenCalledWith({ category: 'LEU' });
      expect(detail).toHaveBeenCalledWith('leu-cam-trai');
      expect(categories).toHaveBeenCalledOnce();
    } finally {
      await app.close();
    }
  });
});
