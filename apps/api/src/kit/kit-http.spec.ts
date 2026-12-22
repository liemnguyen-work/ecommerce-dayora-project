/** Kiểm tra các API tạo bộ, đổi món và liệt kê lựa chọn, gồm mã lỗi và số tiền vượt ngân sách. */

import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';
import { KitAiService } from './kit-ai.service';
import { PrismaService } from '../prisma/prisma.service';

const rules = [
  {
    scenario: 'PICNIC',
    useType: 'seating',
    essential: true,
    mode: 'shared',
    perPerson: 1,
    unit: 'người',
  },
  {
    scenario: 'PICNIC',
    useType: 'drink_personal',
    essential: true,
    mode: 'per_person',
    perPerson: 1,
    unit: 'bình',
  },
  {
    scenario: 'PICNIC',
    useType: 'food_container',
    essential: true,
    mode: 'per_person',
    perPerson: 1,
    unit: 'hộp',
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
  stock: 50,
  reserved: 0,
  status: 'ACTIVE',
  product: {
    name: 'Thảm picnic 4 người',
    status: 'ACTIVE',
    scenarios: ['PICNIC'],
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
    ...matSku.product,
    name: 'Bình nước cá nhân',
  },
};

const foodSku = {
  ...matSku,
  id: 'food-1',
  code: 'FOOD-01',
  useType: 'food_container',
  capacityPeople: null,
  unit: 'Hộp',
  price: 59000,
  product: {
    ...matSku.product,
    name: 'Hộp thực phẩm',
  },
};

const alternativeMat = {
  ...matSku,
  id: 'mat-2',
  code: 'MAT-02',
  capacityPeople: 6,
  price: 319000,
  product: {
    ...matSku.product,
    name: 'Thảm picnic 6 người',
  },
};

describe('Kit HTTP routes', () => {
  let app: INestApplication;
  let baseUrl: string;

  const prisma = {
    shippingRate: { findUnique: vi.fn().mockResolvedValue({ fee: 30000, freeFromValue: null }) },
    ruleSet: {
      findFirst: vi.fn().mockResolvedValue({
        version: 1,
        rules,
      }),
    },
    sku: {
      findMany: vi.fn().mockResolvedValue([
        alternativeMat,
        matSku,
        bottleSku,
        foodSku,
        {
          ...matSku,
          id: 'beach-only-mat',
          code: 'MAT-BEACH',
          price: 1000,
          product: {
            ...matSku.product,
            scenarios: ['BEACH'],
          },
        },
      ]),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [KitController],
      providers: [
        KitService,
        { provide: KitAiService, useValue: { parse: vi.fn() } },
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    app.setGlobalPrefix('api');

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.listen(0, '127.0.0.1');

    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  /** Gửi dữ liệu JSON đến tuyến Kit Builder trên máy chủ thử để kiểm tra cả mã HTTP và nội dung trả về. */
  function post(path: string, body: unknown) {
    return fetch(`${baseUrl}/api/kits/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  it.each([0, -1])('rejects nonpositive budget %i with 400', async (budget) => {
    expect((await post('build', { scenario: 'PICNIC', people: 4, budget })).status).toBe(400);
    expect((await post('adjust', { scenario: 'PICNIC', people: 4, budget })).status).toBe(400);
  });
  it('returns a Vietnamese message for an unknown adjustment rule', async () => {
    const response = await post('adjust', { scenario: 'PICNIC', people: 4, change: { ruleId: 'PICNIC:unknown', skuId: 'mat-1' } });
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body).toMatchObject({ ruleId: 'PICNIC:unknown', message: 'H\u1ea1ng m\u1ee5c \u0111i\u1ec1u ch\u1ec9nh kh\u00f4ng h\u1ee3p l\u1ec7.' });
  });

  it('POST /api/kits/build returns 201 without authentication', async () => {
    const response = await post('build', {
      scenario: 'PICNIC',
      people: 4,
    });

    expect(response.status).toBe(201);

    const body: unknown = await response.json();

    expect(body).toMatchObject({
      ruleSetVersion: 1,
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 1,
          essential: true,
        }),
        expect.objectContaining({
          ruleId: 'PICNIC:drink_personal',
          quantity: 4,
        }),
        expect.objectContaining({
          ruleId: 'PICNIC:food_container',
          quantity: 4,
        }),
      ]),
      subtotal: 1101000,
      shippingFee: 30000,
      total: 1131000,
    });
  });

  it('POST /api/kits/adjust accepts a valid replacement', async () => {
    const response = await post('adjust', {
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
        skuId: 'mat-2',
      },
    });

    expect(response.status).toBe(201);

    const body: unknown = await response.json();

    expect(body).toMatchObject({
      ruleSetVersion: 1,
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 1,
          sku: expect.objectContaining({
            id: 'mat-2',
          }),
        }),
      ]),
    });
  });

  it('POST /api/kits/adjust returns 422 for an invalid SKU', async () => {
    const response = await post('adjust', {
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
        skuId: 'sai',
      },
    });

    expect(response.status).toBe(422);

    const body: unknown = await response.json();

    expect(body).toMatchObject({
      message: expect.any(String),
      ruleId: 'PICNIC:seating',
    });
  });

  it('GET /api/kits/options returns sorted options without authentication', async () => {
    const response = await fetch(
      `${baseUrl}/api/kits/options?scenario=PICNIC&ruleId=PICNIC:seating`,
    );

    expect(response.status).toBe(200);

    const body: unknown = await response.json();

    expect(body).toEqual([
      {
        id: 'mat-1',
        code: 'MAT-01',
        name: 'Thảm picnic 4 người',
        unit: 'Tấm',
        unitQty: 1,
        capacityPeople: 4,
        price: 229000,
        availableStock: 50,
      },
      {
        id: 'mat-2',
        code: 'MAT-02',
        name: 'Thảm picnic 6 người',
        unit: 'Tấm',
        unitQty: 1,
        capacityPeople: 6,
        price: 319000,
        availableStock: 50,
      },
    ]);
  });

  it('GET /api/kits/options returns 404 for an unknown rule', async () => {
    const response = await fetch(
      `${baseUrl}/api/kits/options?scenario=PICNIC&ruleId=PICNIC:unknown`,
    );

    expect(response.status).toBe(404);
  });

  it('POST /api/kits/build rejects an invalid scenario', async () => {
    const response = await post('build', {
      scenario: 'INVALID',
      people: 4,
    });

    expect(response.status).toBe(400);
  });

  it('POST /api/kits/build rejects an invalid people count', async () => {
    const response = await post('build', {
      scenario: 'PICNIC',
      people: 0,
    });

    expect(response.status).toBe(400);
  });

  it('GET /api/kits/options rejects a missing ruleId', async () => {
    const response = await fetch(
      `${baseUrl}/api/kits/options?scenario=PICNIC`,
    );

    expect(response.status).toBe(400);
  });

  it('POST /api/kits/adjust rejects a replacement outside the scenario', async () => {
    const response = await post('adjust', {
      scenario: 'PICNIC',
      people: 4,
      change: {
        ruleId: 'PICNIC:seating',
        skuId: 'beach-only-mat',
      },
    });

    expect(response.status).toBe(422);

    const body: unknown = await response.json();

    expect(body).toMatchObject({
      ruleId: 'PICNIC:seating',
      message: expect.any(String),
    });
  });
  const previousKit = {
    scenario: 'PICNIC',
    people: 4,
    lines: [
      {
        ruleId: 'PICNIC:seating',
        skuId: 'mat-1',
        quantity: 1,
        selected: true,
      },
      {
        ruleId: 'PICNIC:drink_personal',
        skuId: 'bottle-1',
        quantity: 4,
        selected: true,
      },
      {
        ruleId: 'PICNIC:food_container',
        skuId: 'food-1',
        quantity: 4,
        selected: true,
      },
    ],
  };

  it('R05 accepts increasing quantity within budget', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 1500000,
      change: {
        ruleId: 'PICNIC:seating',
        quantity: 2,
      },
    });

    expect(response.status).toBe(201);

    expect(await response.json()).toMatchObject({
      total: 1360000,
      overBudget: false,
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 2,
          sku: expect.objectContaining({
            id: 'mat-1',
          }),
        }),
      ]),
    });
  });

  it('R05 rejects increasing quantity above budget with ruleId', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 1200000,
      change: {
        ruleId: 'PICNIC:seating',
        quantity: 2,
      },
    });

    expect(response.status).toBe(422);

    expect(await response.json()).toMatchObject({
      message: expect.any(String),
      ruleId: 'PICNIC:seating',
    });
  });

  it('R05 allows reducing quantity while still over budget', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 1200000,
      lines: previousKit.lines.map((line) =>
        line.ruleId === 'PICNIC:seating'
          ? { ...line, quantity: 3 }
          : line,
      ),
      change: {
        ruleId: 'PICNIC:seating',
        quantity: 2,
      },
    });

    expect(response.status).toBe(201);

    expect(await response.json()).toMatchObject({
      total: 1360000,
      overBudget: true,
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 2,
        }),
      ]),
    });
  });

  it('R05 recalculates quantity when replacing SKU without quantity', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 2000000,
      lines: previousKit.lines.map((line) =>
        line.ruleId === 'PICNIC:seating'
          ? { ...line, quantity: 2 }
          : line,
      ),
      change: {
        ruleId: 'PICNIC:seating',
        skuId: 'mat-2',
      },
    });

    expect(response.status).toBe(201);

    expect(await response.json()).toMatchObject({
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 1,
          sku: expect.objectContaining({
            id: 'mat-2',
          }),
        }),
      ]),
    });
  });

  it('R05 accepts changing SKU and quantity together', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 2000000,
      change: {
        ruleId: 'PICNIC:seating',
        skuId: 'mat-2',
        quantity: 2,
      },
    });

    expect(response.status).toBe(201);

    expect(await response.json()).toMatchObject({
      lines: expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'PICNIC:seating',
          quantity: 2,
          sku: expect.objectContaining({
            id: 'mat-2',
          }),
        }),
      ]),
    });
  });

  it('R05 rejects change without SKU and quantity', async () => {
    const response = await post('adjust', {
      ...previousKit,
      change: {
        ruleId: 'PICNIC:seating',
      },
    });

    expect(response.status).toBe(400);
  });

  it('R05 rejects invalid quantity', async () => {
    const response = await post('adjust', {
      ...previousKit,
      change: {
        ruleId: 'PICNIC:seating',
        quantity: 0,
      },
    });

    expect(response.status).toBe(400);
  });
  it('R05 returns overBy alongside ruleId over HTTP', async () => {
    const response = await post('adjust', {
      ...previousKit,
      budget: 1200000,
      change: { ruleId: 'PICNIC:seating', quantity: 2 },
    });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ ruleId: 'PICNIC:seating', overBy: 160000 });
  });
  it('BEACH build leaves optional items unselected and below budget', async () => {
    prisma.ruleSet.findFirst.mockResolvedValueOnce({ version: 1, rules: [
      { scenario: 'BEACH', useType: 'seating', essential: true, mode: 'shared', perPerson: 1, unit: 'người' },
      { scenario: 'BEACH', useType: 'drink_cup', essential: false, mode: 'per_person', perPerson: 1, unit: 'ly' },
    ] });
    prisma.sku.findMany.mockResolvedValueOnce([
      { ...matSku, id: 'beach-mat', price: 100000, product: { ...matSku.product, scenarios: ['BEACH'] } },
      { ...bottleSku, id: 'beach-cup', useType: 'drink_cup', price: 5000, product: { ...bottleSku.product, scenarios: ['BEACH'] } },
    ]);
    const response = await post('build', { scenario: 'BEACH', people: 5, budget: 900000, owned: [{ useType: 'seating', quantity: 1, capacityPeople: 4 }] });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      total: 130000,
      overBudget: false,
      lines: expect.arrayContaining([
        expect.objectContaining({ ruleId: 'BEACH:seating', selected: true, quantity: 1 }),
        expect.objectContaining({ ruleId: 'BEACH:drink_cup', selected: false, quantity: 0, lineTotal: 0 }),
      ]),
    });
  });
  it('returns Vietnamese labels and rule and SKU units through the build API', async () => {
    const response = await post('build', { scenario: 'PICNIC', people: 4 });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ lines: expect.arrayContaining([
      expect.objectContaining({ ruleId: 'PICNIC:seating', label: 'Thảm / chỗ ngồi', reason: 'Cần 4 người, đã có 0; mua 1 Tấm.' }),
    ]) });
  });
});
