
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

  function post(path: string, body: unknown) {
    return fetch(`${baseUrl}/api/kits/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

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

});
