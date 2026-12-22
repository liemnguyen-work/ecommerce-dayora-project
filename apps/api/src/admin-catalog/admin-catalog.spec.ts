/** Kiểm tra quyền quản trị và các ràng buộc khi sửa nhóm hàng, sản phẩm, giá và tồn kho của từng SKU. */

import 'reflect-metadata';

import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';

import { AppModule } from '../app.module.js';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Mô phỏng Prisma: không kết nối cơ sở dữ liệu thật.
const prisma = {
  user: {
    findUnique: vi.fn(),
  },
  category: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  product: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
    sku: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
};

// Dữ liệu SKU dùng cho các ca kiểm thử.
const sku = {
  id: 's1',
  productId: 'p1',
  code: 'DAY-TM-001',
  price: 100,
  salePrice: 80,
  stock: 10,
  reserved: 3,
  status: 'ACTIVE',
};

// Dữ liệu tạo SKU.
const newSku = {
  productId: 'p1',
  code: 'DAY-TM-002',
  price: 100,
  stock: 10,
  color: 'Xanh',
  unit: 'cái',
  useType: 'seating',
};

// Dữ liệu tạo Product.
const product = {
  categoryId: 'c1',
  slug: 'item',
  name: 'San pham test',
};

let app: INestApplication;
let auth: AuthService;
let currentRole: 'ADMIN' | 'CUSTOMER' = 'ADMIN';

/** Ký mã phiên cho tài khoản thử để yêu cầu HTTP đi qua bước xác thực thật. */
function cookie() {
  return `access_token=${auth.signToken('test-user')}`;
}
describe('admin catalog HTTP', () => {
  it('updates SKU width with one decimal place', async () => {
    prisma.sku.findUnique.mockResolvedValueOnce(sku);

    prisma.sku.updateMany.mockResolvedValueOnce({
      count: 1,
    });

    prisma.sku.findUniqueOrThrow.mockResolvedValueOnce({
      ...sku,
      widthCm: '2.5',
    });

    const response = await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ widthCm: 2.5 })
      .expect(200);

    expect(response.body.widthCm).toBe('2.5');

    expect(prisma.sku.updateMany).toHaveBeenCalledWith({
      where: {
        id: 's1',
        price: 100,
        salePrice: 80,
        stock: 10,
        reserved: 3,
      },
      data: expect.objectContaining({
        widthCm: 2.5,
      }),
    });
  });

  it('accepts one decimal place for all SKU dimensions', async () => {
    const dimensions = {
      lengthCm: 140.5,
      widthCm: 150.2,
      heightCm: 2.5,
    };

    prisma.sku.findUnique.mockResolvedValueOnce(sku);
    prisma.sku.updateMany.mockResolvedValueOnce({ count: 1 });

    prisma.sku.findUniqueOrThrow.mockResolvedValueOnce({
      ...sku,
      lengthCm: '140.5',
      widthCm: '150.2',
      heightCm: '2.5',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send(dimensions)
      .expect(200);

    expect(prisma.sku.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining(dimensions),
      }),
    );
  });

  it('rejects invalid decimal SKU dimensions', async () => {
    const fields = ['lengthCm', 'widthCm', 'heightCm'];

    for (const field of fields) {
      for (const value of [-0.1, 2.55, 100000, '2.5']) {
        await request(app.getHttpServer())
          .patch('/api/admin/skus/s1')
          .set('Cookie', cookie())
          .send({ [field]: value })
          .expect(400);
      }
    }

    expect(prisma.sku.findUnique).not.toHaveBeenCalled();
    expect(prisma.sku.updateMany).not.toHaveBeenCalled();
  });

  it('rejects null for non-nullable SKU fields', async () => {
    const fields = [
      'price',
      'stock',
      'color',
      'unit',
      'useType',
      'unitQty',
      'status',
    ];

    for (const field of fields) {
      await request(app.getHttpServer())
        .patch('/api/admin/skus/s1')
        .set('Cookie', cookie())
        .send({ [field]: null })
        .expect(400);
    }

    expect(prisma.sku.findUnique).not.toHaveBeenCalled();
    expect(prisma.sku.updateMany).not.toHaveBeenCalled();
  });

  it('allows null for nullable SKU fields', async () => {
    const nullableFields = {
      salePrice: null,
      lengthCm: null,
      widthCm: null,
      heightCm: null,
      volumeMl: null,
      capacityPeople: null,
      imageUrl: null,
      imageSource: null,
    };

    prisma.sku.findUnique.mockResolvedValueOnce(sku);
    prisma.sku.updateMany.mockResolvedValueOnce({ count: 1 });

    prisma.sku.findUniqueOrThrow.mockResolvedValueOnce({
      ...sku,
      ...nullableFields,
    });

    const response = await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send(nullableFields)
      .expect(200);

    expect(response.body.widthCm).toBeNull();
    expect(response.body.salePrice).toBeNull();

    expect(prisma.sku.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining(nullableFields),
      }),
    );
  });

  it('preserves omitted SKU fields during partial update', async () => {
    prisma.sku.findUnique.mockResolvedValueOnce(sku);
    prisma.sku.updateMany.mockResolvedValueOnce({ count: 1 });

    prisma.sku.findUniqueOrThrow.mockResolvedValueOnce({
      ...sku,
      stock: 8,
    });

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ stock: 8 })
      .expect(200);

    expect(prisma.sku.updateMany).toHaveBeenCalledWith({
      where: {
        id: 's1',
        price: 100,
        salePrice: 80,
        stock: 10,
        reserved: 3,
      },
      data: {
        stock: 8,
      },
    });
  });

  it('keeps price, stock and quantity fields as integers', async () => {
    for (const field of ['price', 'stock', 'unitQty']) {
      await request(app.getHttpServer())
        .patch('/api/admin/skus/s1')
        .set('Cookie', cookie())
        .send({ [field]: 2.5 })
        .expect(400);
    }

    expect(prisma.sku.updateMany).not.toHaveBeenCalled();
  });
  it('lists SKUs with default pagination', async () => {
    prisma.sku.findMany.mockResolvedValueOnce([sku]);
    prisma.sku.count.mockResolvedValueOnce(1);

    const response = await request(app.getHttpServer())
      .get('/api/admin/skus')
      .set('Cookie', cookie())
      .expect(200);

    expect(response.body).toEqual({
      items: [sku],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    expect(prisma.sku.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: [{ code: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 20,
    });

    expect(prisma.sku.count).toHaveBeenCalledWith({
      where: {},
    });
  });

  it('paginates SKUs and filters by productId', async () => {
    prisma.sku.findMany.mockResolvedValueOnce([sku]);
    prisma.sku.count.mockResolvedValueOnce(25);

    const response = await request(app.getHttpServer())
      .get('/api/admin/skus?page=2&limit=10&productId=p1')
      .set('Cookie', cookie())
      .expect(200);

    expect(response.body).toEqual({
      items: [sku],
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
    });

    expect(prisma.sku.findMany).toHaveBeenCalledWith({
      where: { productId: 'p1' },
      orderBy: [{ code: 'asc' }, { id: 'asc' }],
      skip: 10,
      take: 10,
    });

    expect(prisma.sku.count).toHaveBeenCalledWith({
      where: { productId: 'p1' },
    });
  });

  it('returns an empty page when no SKU matches', async () => {
    prisma.sku.findMany.mockResolvedValueOnce([]);
    prisma.sku.count.mockResolvedValueOnce(0);

    const response = await request(app.getHttpServer())
      .get('/api/admin/skus?productId=missing')
      .set('Cookie', cookie())
      .expect(200);

    expect(response.body).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });
  });

  it('rejects invalid SKU pagination parameters', async () => {
    for (const query of [
      'page=0',
      'page=-1',
      'page=1.5',
      'page=abc',
      'page=1000001',
      'limit=0',
      'limit=-1',
      'limit=1.5',
      'limit=101',
      'limit=abc',
      'productId=',
      'productId=%20%20',
    ]) {
      await request(app.getHttpServer())
        .get(`/api/admin/skus?${query}`)
        .set('Cookie', cookie())
        .expect(400);
    }

    expect(prisma.sku.findMany).not.toHaveBeenCalled();
    expect(prisma.sku.count).not.toHaveBeenCalled();
  });

  it('creates a SKU for an existing product', async () => {
    prisma.product.findUnique.mockResolvedValueOnce({
      id: 'p1',
    });

    const created = {
      id: 's-new',
      ...newSku,
      reserved: 0,
      unitQty: 1,
      status: 'ACTIVE',
    };

    prisma.sku.create.mockResolvedValueOnce(created);

    const response = await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send(newSku)
      .expect(201);

    expect(response.body).toEqual(created);

    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: 'p1' },
      select: { id: true },
    });

    expect(prisma.sku.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ...newSku,
        reserved: 0,
        unitQty: 1,
        status: 'ACTIVE',
      }),
    });
  });

  it('returns 409 for a duplicate SKU code', async () => {
    prisma.product.findUnique.mockResolvedValueOnce({
      id: 'p1',
    });

    prisma.sku.create.mockRejectedValueOnce({
      code: 'P2002',
    });

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send(newSku)
      .expect(409);
  });

  it('returns 404 when creating a SKU for a missing product', async () => {
    prisma.product.findUnique.mockResolvedValueOnce(null);

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send({
        ...newSku,
        productId: 'missing',
      })
      .expect(404);

    expect(prisma.sku.create).not.toHaveBeenCalled();
  });

  it('uses default SKU stock, quantity and status', async () => {
    const input = {
      productId: 'p1',
      code: 'DAY-TM-003',
      price: 100,
      color: 'Kem',
      unit: 'cái',
      useType: 'seating',
    };

    prisma.product.findUnique.mockResolvedValueOnce({
      id: 'p1',
    });

    prisma.sku.create.mockResolvedValueOnce({
      id: 's-new',
      ...input,
      stock: 0,
      reserved: 0,
      unitQty: 1,
      status: 'ACTIVE',
    });

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send(input)
      .expect(201);

    expect(prisma.sku.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ...input,
        stock: 0,
        reserved: 0,
        unitQty: 1,
        status: 'ACTIVE',
      }),
    });
  });

  it('does not allow clients to set reserved stock', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send({
        ...newSku,
        reserved: 5,
      })
      .expect(400);

    expect(prisma.sku.create).not.toHaveBeenCalled();
  });

  it('requires admin role for listing and creating SKUs', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/skus')
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .send(newSku)
      .expect(401);

    currentRole = 'CUSTOMER';

    await request(app.getHttpServer())
      .get('/api/admin/skus')
      .set('Cookie', cookie())
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send(newSku)
      .expect(403);

    expect(prisma.sku.findMany).not.toHaveBeenCalled();
    expect(prisma.sku.create).not.toHaveBeenCalled();
  });
  it('creates a category successfully', async () => {
    const input = {
      code: 'TEST',
      name: 'Nhóm hàng mới',
      sortOrder: 5,
    };

    const category = {
      id: 'c-new',
      ...input,
    };

    prisma.category.create.mockResolvedValueOnce(category);

    const response = await request(app.getHttpServer())
      .post('/api/admin/categories')
      .set('Cookie', cookie())
      .send(input)
      .expect(201);

    expect(response.body).toEqual(category);

    expect(prisma.category.create).toHaveBeenCalledWith({
      data: input,
    });
  });

  it('returns 409 when creating a duplicate category code', async () => {
    prisma.category.create.mockRejectedValueOnce({
      code: 'P2002',
    });

    await request(app.getHttpServer())
      .post('/api/admin/categories')
      .set('Cookie', cookie())
      .send({
        code: 'TM',
        name: 'Nhóm hàng trùng mã',
        sortOrder: 0,
      })
      .expect(409);
  });

  it('updates category name and sort order', async () => {
    const updated = {
      id: 'c1',
      code: 'TM',
      name: 'Thảm picnic mới',
      sortOrder: 3,
    };

    prisma.category.update.mockResolvedValueOnce(updated);

    const response = await request(app.getHttpServer())
      .patch('/api/admin/categories/c1')
      .set('Cookie', cookie())
      .send({
        name: 'Thảm picnic mới',
        sortOrder: 3,
      })
      .expect(200);

    expect(response.body).toEqual(updated);

    expect(prisma.category.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: {
        name: 'Thảm picnic mới',
        sortOrder: 3,
      },
    });
  });

  it('preserves omitted category fields on partial update', async () => {
    prisma.category.update.mockResolvedValueOnce({
      id: 'c1',
      code: 'TM',
      name: 'Tên mới',
      sortOrder: 2,
    });

    await request(app.getHttpServer())
      .patch('/api/admin/categories/c1')
      .set('Cookie', cookie())
      .send({ name: 'Tên mới' })
      .expect(200);

    expect(prisma.category.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: {
        name: 'Tên mới',
      },
    });
  });

  it('returns 404 when updating a missing category', async () => {
    prisma.category.update.mockRejectedValueOnce({
      code: 'P2025',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/categories/missing')
      .set('Cookie', cookie())
      .send({ name: 'Tên mới' })
      .expect(404);
  });

  it('returns 409 when updating to a duplicate category code', async () => {
    prisma.category.update.mockRejectedValueOnce({
      code: 'P2002',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/categories/c1')
      .set('Cookie', cookie())
      .send({ code: 'BL' })
      .expect(409);
  });

  it('rejects invalid category data before Prisma', async () => {
    const valid = {
      code: 'TEST',
      name: 'Nhóm hàng test',
      sortOrder: 1,
    };

    for (const input of [
      { ...valid, code: '' },
      { ...valid, code: '   ' },
      { ...valid, name: '' },
      { ...valid, name: '   ' },
      { ...valid, sortOrder: -1 },
      { ...valid, sortOrder: 1.5 },
      { ...valid, sortOrder: null },
    ]) {
      await request(app.getHttpServer())
        .post('/api/admin/categories')
        .set('Cookie', cookie())
        .send(input)
        .expect(400);
    }

    for (const input of [
      { name: '' },
      { name: '   ' },
      { name: null },
      { code: null },
      { sortOrder: null },
      { sortOrder: -1 },
      { sortOrder: 1.5 },
    ]) {
      await request(app.getHttpServer())
        .patch('/api/admin/categories/c1')
        .set('Cookie', cookie())
        .send(input)
        .expect(400);
    }

    expect(prisma.category.create).not.toHaveBeenCalled();
    expect(prisma.category.update).not.toHaveBeenCalled();
  });

  it('requires admin role for category creation and update', async () => {
    const input = {
      code: 'TEST',
      name: 'Nhóm hàng test',
      sortOrder: 1,
    };

    await request(app.getHttpServer())
      .post('/api/admin/categories')
      .send(input)
      .expect(401);

    await request(app.getHttpServer())
      .patch('/api/admin/categories/c1')
      .send({ name: 'Tên mới' })
      .expect(401);

    currentRole = 'CUSTOMER';

    await request(app.getHttpServer())
      .post('/api/admin/categories')
      .set('Cookie', cookie())
      .send(input)
      .expect(403);

    await request(app.getHttpServer())
      .patch('/api/admin/categories/c1')
      .set('Cookie', cookie())
      .send({ name: 'Tên mới' })
      .expect(403);

    expect(prisma.category.create).not.toHaveBeenCalled();
    expect(prisma.category.update).not.toHaveBeenCalled();
  });


  it('returns products with SKU relations for the admin editor', async () => {
    const products = [{ id: 'p1', ...product, status: 'ACTIVE', skus: [sku] }];
    prisma.product.findMany.mockResolvedValue(products);
    const response = await request(app.getHttpServer())
      .get('/api/admin/products')
      .set('Cookie', cookie())
      .expect(200);
    expect(response.body).toEqual(products);
    expect(prisma.product.findMany).toHaveBeenCalledWith({ include: { skus: true } });
  });
  beforeAll(async () => {
    process.env.JWT_SECRET = 'dayora-admin-catalog-test-secret';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleRef.createNestApplication();

    app.setGlobalPrefix('api');

    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    auth = app.get(AuthService);

    vi.spyOn(auth, 'getUser').mockImplementation(async (id) => ({
      id,
      email: 'test@example.com',
      fullName: 'Test User',
      phone: null,
      role: currentRole,
      isActive: true,
      createdAt: new Date(),
    }));
  });

    beforeEach(() => {
    vi.clearAllMocks();

    for (const model of Object.values(prisma)) {
      for (const mock of Object.values(model)) {
        mock.mockReset();
      }
    }

    currentRole = 'ADMIN';
  });
  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // TEST 1 — Xác thực và phân quyền ADMIN.
  it('requires authentication and admin role', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/products')
      .expect(401);

    currentRole = 'CUSTOMER';

    await request(app.getHttpServer())
      .get('/api/admin/products')
      .set('Cookie', cookie())
      .expect(403);

    currentRole = 'ADMIN';

    prisma.product.findMany.mockResolvedValueOnce([
      { status: 'INACTIVE' },
    ]);

    const response = await request(app.getHttpServer())
      .get('/api/admin/products')
      .set('Cookie', cookie())
      .expect(200);

    expect(response.body).toEqual([
      { status: 'INACTIVE' },
    ]);

    expect(prisma.product.findMany.mock.calls[0][0])
      .not.toHaveProperty('where');
  });

  // TEST 2 — Giá không hợp lệ và mã SKU bất biến.
  it('rejects invalid prices and immutable SKU codes', async () => {
    for (const price of [-1, 1.5, '100']) {
      await request(app.getHttpServer())
        .post('/api/admin/skus')
        .set('Cookie', cookie())
        .send({ ...newSku, price })
        .expect(400);
    }

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send({ ...newSku, code: 'bad' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/admin/skus')
      .set('Cookie', cookie())
      .send({ ...newSku, salePrice: 100 })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ code: 'DAY-TM-002' })
      .expect(400);

    expect(prisma.sku.create).not.toHaveBeenCalled();
  });

  // TEST 3 — Giá, tồn kho và số lượng đã đặt giữ.
  it('validates updates against existing price and reservations', async () => {
    prisma.sku.findUnique.mockResolvedValue(sku);

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ stock: 2 })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ price: 80 })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ salePrice: 101 })
      .expect(400);

    expect(prisma.sku.updateMany).not.toHaveBeenCalled();

    prisma.sku.updateMany.mockResolvedValueOnce({ count: 1 });

    prisma.sku.findUniqueOrThrow.mockResolvedValueOnce({
      ...sku,
      stock: 3,
      salePrice: null,
    });

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ stock: 3, salePrice: null })
      .expect(200);

    expect(prisma.sku.updateMany).toHaveBeenCalledWith({
      where: {
        id: 's1',
        price: 100,
        salePrice: 80,
        stock: 10,
        reserved: 3,
      },
      data: {
        stock: 3,
        salePrice: null,
      },
    });

    prisma.sku.updateMany.mockResolvedValueOnce({ count: 0 });

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1')
      .set('Cookie', cookie())
      .send({ stock: 4 })
      .expect(409);
  });

  // TEST 4 — Ẩn Product/SKU thay vì xóa.
  it('hides product and SKU by setting inactive', async () => {
    prisma.product.update.mockResolvedValue({
      id: 'p1',
      status: 'INACTIVE',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/products/p1/hide')
      .set('Cookie', cookie())
      .expect(200);

    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { status: 'INACTIVE' },
    });

    prisma.sku.findUnique.mockResolvedValue(sku);

    prisma.sku.updateMany.mockResolvedValue({ count: 1 });

    prisma.sku.findUniqueOrThrow.mockResolvedValue({
      ...sku,
      status: 'INACTIVE',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/skus/s1/hide')
      .set('Cookie', cookie())
      .expect(200);

    expect(prisma.sku.updateMany.mock.calls[0][0].data)
      .toEqual({ status: 'INACTIVE' });
  });

  // TEST 5 — Trùng slug phải trả HTTP 409.
  it('returns conflict for duplicate slug on create and update', async () => {
    prisma.product.create.mockRejectedValueOnce({
      code: 'P2002',
    });

    await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Cookie', cookie())
      .send(product)
      .expect(409);

    prisma.product.update.mockRejectedValueOnce({
      code: 'P2002',
    });

    await request(app.getHttpServer())
      .patch('/api/admin/products/p1')
      .set('Cookie', cookie())
      .send({ slug: 'item' })
      .expect(409);
  });
  it('creates product with scenarios', async () => {
  prisma.product.create.mockResolvedValueOnce({
    id: 'p-new',
    ...product,
    scenarios: ['PICNIC', 'DATE', 'BEACH'],
  });

  const response = await request(app.getHttpServer())
    .post('/api/admin/products')
    .set('Cookie', cookie())
    .send({
      ...product,
      scenarios: ['PICNIC', 'DATE', 'BEACH'],
    })
    .expect(201);

  expect(response.body.scenarios).toEqual([
    'PICNIC',
    'DATE',
    'BEACH',
  ]);

  expect(prisma.product.create).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        scenarios: ['PICNIC', 'DATE', 'BEACH'],
      }),
    }),
  );
});
it('updates scenarios and preserves omitted field', async () => {
  prisma.product.update.mockResolvedValueOnce({
    id: 'p1',
    scenarios: ['BEACH'],
  });

  await request(app.getHttpServer())
    .patch('/api/admin/products/p1')
    .set('Cookie', cookie())
    .send({ scenarios: ['BEACH'] })
    .expect(200);

  expect(prisma.product.update).toHaveBeenLastCalledWith(
    expect.objectContaining({
      where: { id: 'p1' },
      data: expect.objectContaining({
        scenarios: { set: ['BEACH'] },
      }),
    }),
  );

  prisma.product.update.mockResolvedValueOnce({
    id: 'p1',
    name: 'Tên mới',
    scenarios: ['BEACH'],
  });

  await request(app.getHttpServer())
    .patch('/api/admin/products/p1')
    .set('Cookie', cookie())
    .send({ name: 'Tên mới' })
    .expect(200);

  const preserveCall =
    prisma.product.update.mock.lastCall?.[0];

  expect(preserveCall?.data).not.toHaveProperty('scenarios');

  prisma.product.update.mockResolvedValueOnce({
    id: 'p1',
    scenarios: [],
  });

  await request(app.getHttpServer())
    .patch('/api/admin/products/p1')
    .set('Cookie', cookie())
    .send({ scenarios: [] })
    .expect(200);

  expect(prisma.product.update).toHaveBeenLastCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        scenarios: { set: [] },
      }),
    }),
  );
});
it('rejects invalid scenarios before Prisma', async () => {
  await request(app.getHttpServer())
    .post('/api/admin/products')
    .set('Cookie', cookie())
    .send({
      ...product,
      scenarios: ['INVALID'],
    })
    .expect(400);

  await request(app.getHttpServer())
    .patch('/api/admin/products/p1')
    .set('Cookie', cookie())
    .send({
      scenarios: ['BEACH', 'INVALID'],
    })
    .expect(400);

  expect(prisma.product.create).not.toHaveBeenCalled();
  expect(prisma.product.update).not.toHaveBeenCalled();
});
it('returns 404 when hiding a missing product', async () => {
  prisma.product.update.mockRejectedValueOnce({
    code: 'P2025',
  });

  const response = await request(app.getHttpServer())
    .patch('/api/admin/products/missing/hide')
    .set('Cookie', cookie())
    .expect(404);

  expect(response.body.statusCode).toBe(404);

  expect(prisma.product.update).toHaveBeenCalledWith({
    where: { id: 'missing' },
    data: { status: 'INACTIVE' },
  });
});
});
