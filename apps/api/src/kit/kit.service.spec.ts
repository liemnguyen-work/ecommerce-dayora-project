/** Kiểm tra dịch vụ tạo bộ đọc đúng phiên bản đã phát hành, lọc SKU theo tình huống và lấy phí giao từ cấu hình. */


import { describe, expect, it, vi } from 'vitest';
import {
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { KitService } from './kit.service';
import type { PrismaService } from '../prisma/prisma.service';

/** Mô phỏng quy tắc, biến thể và phí giao để kiểm tra riêng cách đọc dữ liệu và tính bộ. */
function setup(ruleset: unknown, skus: unknown[] = []) {
  const prisma = {
    shippingRate: { findUnique: vi.fn().mockResolvedValue({ fee: 30000, freeFromValue: null }) },
    ruleSet: {
      findFirst: vi.fn().mockResolvedValue(ruleset),
    },
    sku: {
      findMany: vi.fn().mockResolvedValue(skus),
    },
  };

  const service = new KitService(
    prisma as unknown as PrismaService,
  );

  return { prisma, service };
}

describe('KitService.data', () => {
  it('returns 503 when no published RuleSet exists', async () => {
    const { prisma, service } = setup(null);

    await expect(service['data']()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    expect(prisma.sku.findMany).not.toHaveBeenCalled();
  });

  it('returns 503 when rules is not an array', async () => {
    const { service } = setup({
      version: 1,
      rules: {},
    });

    await expect(service['data']()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('queries the latest published RuleSet', async () => {
    const { prisma, service } = setup({
      version: 3,
      rules: [],
    });

    await service['data']();

    expect(prisma.ruleSet.findFirst).toHaveBeenCalledWith({
      where: {
        status: 'PUBLISHED',
      },
      orderBy: {
        version: 'desc',
      },
    });
  });

  it('queries only active SKUs and active products', async () => {
    const { prisma, service } = setup({
      version: 1,
      rules: [],
    });

    await service['data']();

    expect(prisma.sku.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          product: {
            status: 'ACTIVE',
          },
        },
      }),
    );
  });

  it('returns rules, skus and the published version', async () => {
    const rules = [
      {
        scenario: 'PICNIC',
        useType: 'seating',
        mode: 'shared',
        perPerson: 1,
        essential: true,
      },
    ];

    const skus = [
      {
        id: 'sku-1',
        code: 'MAT-01',
        status: 'ACTIVE',
        product: {
          name: 'Tham picnic',
          status: 'ACTIVE',
          scenarios: ['PICNIC', 'DATE'],
        },
      },
    ];

    const { service } = setup(
      {
        version: 2,
        rules,
      },
      skus,
    );

    const result = await service['data']();

    expect(result).toEqual({
      rules,
      skus: [
        {
          ...skus[0],
          scenarios: ['PICNIC', 'DATE'],
        },
      ],
      version: 2,
    });
  });
});

const picnicRules = [
  {
    scenario: 'PICNIC',
    useType: 'seating',
    mode: 'shared',
    perPerson: 1,
    essential: true,
    unit: 'người',
  },
  {
    scenario: 'PICNIC',
    useType: 'drink_personal',
    mode: 'per_person',
    perPerson: 1,
    essential: true,
    unit: 'bình',
  },
  {
    scenario: 'PICNIC',
    useType: 'drink_cup',
    mode: 'per_person',
    perPerson: 1,
    essential: false,
    unit: 'ly',
  },
];

const matSku = {
  id: 'mat-1',
  code: 'MAT-01',
  useType: 'seating',
  capacityPeople: 4,
  unitQty: 1,
  unit: 'Tấm',
  price: 229000,
  salePrice: null,
  stock: 10,
  reserved: 2,
  status: 'ACTIVE',
  product: {
    name: 'Thảm picnic 4 người',
    status: 'ACTIVE',
    scenarios: ['PICNIC', 'BEACH'],
  },
};

const bottleSku = {
  ...matSku,
  id: 'bottle-1',
  code: 'BOTTLE-01',
  useType: 'drink_personal',
  capacityPeople: null,
  unit: 'Bình',
  price: 159000,
  product: {
    name: 'Bình nước cá nhân',
    status: 'ACTIVE',
    scenarios: ['PICNIC'],
  },
};

const cupSku = {
  ...bottleSku,
  id: 'cup-1',
  code: 'CUP-01',
  useType: 'drink_cup',
  unit: 'Ly',
  price: 79000,
  product: {
    name: 'Ly picnic',
    status: 'ACTIVE',
    scenarios: ['PICNIC'],
  },
};

describe('KitService.build', () => {
  it('returns the published RuleSet version', async () => {
    const { service } = setup(
      {
        version: 3,
        rules: picnicRules,
      },
      [matSku, bottleSku, cupSku],
    );

    const result = await service.build({
      scenario: 'PICNIC',
      people: 4,
    });

    expect(result.ruleSetVersion).toBe(3);
  });

  it('builds kit quantities using the shared engine', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku, bottleSku, cupSku],
    );

    const result = await service.build({
      scenario: 'PICNIC',
      people: 4,
    });

    expect(result.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 1,
          lineTotal: 229000,
        }),
        expect.objectContaining({
          ruleId: 'PICNIC:drink_personal',
          quantity: 4,
          lineTotal: 636000,
        }),
      ]),
    );
  });

  it('returns the essential flag for each kit line', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku, bottleSku, cupSku],
    );

    const result = await service.build({
      scenario: 'PICNIC',
      people: 4,
    });

    expect(result.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          essential: true,
        }),
        expect.objectContaining({
          ruleId: 'PICNIC:drink_cup',
          essential: false,
        }),
      ]),
    );
  });

  it('returns 422 with ruleId for an invalid adjustment', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku, bottleSku],
    );

    const input = {
      scenario: 'PICNIC',
      people: 4,
      lines: [
        {
          ruleId: 'PICNIC:seating',
          quantity: 1,
          selected: true,
        },
      ],
      change: {
        ruleId: 'PICNIC:seating',
        skuId: 'invalid-sku',
      },
    };

    await expect(
      service.build(input),
    ).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );

    await expect(service.build(input)).rejects.toMatchObject({
      status: 422,
      response: expect.objectContaining({
        message: expect.any(String),
        ruleId: 'PICNIC:seating',
      }),
    });
  });

  it('returns 503 when a published rule has invalid data', async () => {
    const { service } = setup({
      version: 1,
      rules: [
        {
          ...picnicRules[0],
          perPerson: 0,
        },
      ],
    });

    await expect(
      service.build({
        scenario: 'PICNIC',
        people: 4,
      }),
    ).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

describe('KitService.options', () => {
  it('returns options sorted by effective price', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [
        {
          ...matSku,
          id: 'mat-expensive',
          code: 'MAT-03',
          price: 300000,
        },
        {
          ...matSku,
          id: 'mat-cheap',
          code: 'MAT-01',
          price: 100000,
        },
        {
          ...matSku,
          id: 'mat-middle',
          code: 'MAT-02',
          price: 200000,
        },
      ],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result.map((sku) => sku.price)).toEqual([
      100000,
      200000,
      300000,
    ]);
  });

  it('sorts options by code when prices are equal', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [
        {
          ...matSku,
          id: 'mat-b',
          code: 'MAT-B',
        },
        {
          ...matSku,
          id: 'mat-a',
          code: 'MAT-A',
        },
      ],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result.map((sku) => sku.code)).toEqual([
      'MAT-A',
      'MAT-B',
    ]);
  });

  it('uses salePrice instead of regular price when present', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [
        matSku,
        {
          ...matSku,
          id: 'mat-sale',
          code: 'MAT-SALE',
          price: 300000,
          salePrice: 99000,
        },
      ],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result[0]).toMatchObject({
      id: 'mat-sale',
      price: 99000,
    });
  });

  it('excludes SKUs with no available stock', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [
        matSku,
        {
          ...matSku,
          id: 'mat-reserved',
          code: 'MAT-RESERVED',
          stock: 5,
          reserved: 5,
        },
      ],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result.map((sku) => sku.id)).toEqual([
      'mat-1',
    ]);
  });

  it('excludes SKUs that do not match the rule', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku, bottleSku, cupSku],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result.map((sku) => sku.id)).toEqual([
      'mat-1',
    ]);
  });

  it('returns the required SKU option fields', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result).toEqual([
      {
        id: 'mat-1',
        code: 'MAT-01',
        name: 'Thảm picnic 4 người',
        unit: 'Tấm',
        unitQty: 1,
        capacityPeople: 4,
        price: 229000,
        availableStock: 8,
      },
    ]);
  });

  it('returns 404 when the requested rule does not exist', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku],
    );

    await expect(
      service.options('PICNIC', 'PICNIC:unknown'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});


describe('KitService scenario filtering', () => {
  const beachOnlyMat = {
    ...matSku,
    id: 'beach-only-mat',
    code: 'MAT-BEACH',
    price: 1000,
    product: {
      ...matSku.product,
      scenarios: ['BEACH'],
    },
  };

  it('excludes products outside the requested scenario in build', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [beachOnlyMat, matSku, bottleSku, cupSku],
    );

    const result = await service.build({
      scenario: 'PICNIC',
      people: 4,
    });

    expect(
      result.lines.find(
        (line) => line.ruleId === 'PICNIC:seating',
      ),
    ).toMatchObject({
      sku: {
        id: 'mat-1',
      },
    });
  });

  it('rejects an adjustment to a product outside the scenario', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [matSku, beachOnlyMat],
    );

    await expect(
      service.build({
        scenario: 'PICNIC',
        people: 4,
        change: {
          ruleId: 'PICNIC:seating',
          skuId: 'beach-only-mat',
        },
      }),
    ).rejects.toMatchObject({
      status: 422,
      response: expect.objectContaining({
        ruleId: 'PICNIC:seating',
      }),
    });
  });

  it('excludes products outside the requested scenario in options', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [beachOnlyMat, matSku],
    );

    const result = await service.options(
      'PICNIC',
      'PICNIC:seating',
    );

    expect(result.map((sku) => sku.id)).toEqual([
      'mat-1',
    ]);
  });

  it('still deducts customer-owned items by use type and capacity', async () => {
    const { service } = setup(
      {
        version: 1,
        rules: picnicRules,
      },
      [beachOnlyMat],
    );

    const result = await service.build({
      scenario: 'PICNIC',
      people: 4,
      owned: [
        {
          useType: 'seating',
          quantity: 1,
          capacityPeople: 4,
        },
      ],
    });

    expect(
      result.lines.find(
        (line) => line.ruleId === 'PICNIC:seating',
      ),
    ).toMatchObject({
      required: 4,
      owned: 4,
      toBuy: 0,
      quantity: 0,
      sku: null,
    });
  });
});


describe('KitService persisted mode mapping', () => {
  const baseRule = {
    scenario: 'PICNIC',
    useType: 'seating',
    essential: true,
    perPerson: 1,
  };

  it.each([
    ['shared', 'shared'],
    ['per_person', 'personal'],
  ])('maps DB mode %s to engine mode %s', (dbMode, engineMode) => {
    const { service } = setup(null);

    const result = service['normalizeRules']([
      { ...baseRule, mode: dbMode },
    ]);

    expect(result).toEqual([
      expect.objectContaining({
        id: 'PICNIC:seating',
        mode: engineMode,
        kind: 'ESSENTIAL',
        perPerson: 1,
      }),
    ]);
  });

  it.each(['personal', 'unknown', undefined])(
    'rejects invalid persisted mode %s',
    (mode) => {
      const { service } = setup(null);

      expect(() =>
        service['normalizeRules']([
          { ...baseRule, mode },
        ]),
      ).toThrow(ServiceUnavailableException);
    },
  );
});


describe('kit shipping estimate uses configured rate', () => {
  it('uses the current shipping rate instead of a fixed amount', async () => {
    const { service, prisma } = setup({ version: 1, rules: [] });
    prisma.shippingRate.findUnique.mockResolvedValueOnce({ fee: 17000, freeFromValue: null });
    await expect(service.build({ scenario: 'PICNIC', people: 1 })).resolves.toMatchObject({ shippingFee: 17000, total: 17000, shippingFeeEstimated: true });
    expect(prisma.shippingRate.findUnique).toHaveBeenCalledWith({ where: { zone: 'HCM_OUTER' } });
  });
});
