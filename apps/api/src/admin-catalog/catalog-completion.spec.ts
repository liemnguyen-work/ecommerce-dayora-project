/** Kiểm tra gợi ý theo giỏ riêng của khách, chỉnh sản phẩm độc lập với SKU và chỉ xóa nhóm hàng trống. */

import 'reflect-metadata';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module.js';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Gửi HTTP qua guard, kiểm tra dữ liệu và service NestJS thật. Prisma được thay bằng đối tượng giả lập nên không ghi database.
const prisma = {
  category: { deleteMany: vi.fn(), findUnique: vi.fn() },
  product: { create: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  cart: { findUnique: vi.fn() },
};
let app: INestApplication;
let auth: AuthService;
let role: 'ADMIN' | 'CUSTOMER' = 'ADMIN';
const input = { categoryId: 'c1', slug: 'test-product', name: 'Sản phẩm thử' };
/** Tạo cookie đã ký cho tài khoản dùng trong các ca quản trị và gợi ý giỏ hàng. */
const cookie = () => `access_token=${auth.signToken('completion-test')}`;
describe('catalog completion HTTP (mock database)', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = 'local-catalog-completion-test-only';
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PrismaService).useValue(prisma).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init(); auth = app.get(AuthService);
    vi.spyOn(auth, 'getUser').mockImplementation(async id => ({ id, role, email: 'local@example.test', fullName: 'Local test', phone: null, isActive: true, createdAt: new Date() }));
  });
  beforeEach(() => { vi.clearAllMocks(); Object.values(prisma).forEach(model => Object.values(model).forEach(mock => mock.mockReset())); role = 'ADMIN'; });
  afterAll(async () => { await app.close(); });

  it('authenticates recommendations and isolates the current user cart', async () => {
    await request(app.getHttpServer()).get('/api/cart/recommendations').expect(401);
    role = 'CUSTOMER'; prisma.cart.findUnique.mockResolvedValue(null); prisma.product.findMany.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/api/cart/recommendations').set('Cookie', cookie()).expect(200, { items: [] });
    expect(prisma.cart.findUnique.mock.calls[0][0].where).toEqual({ userId: 'completion-test' });
  });

  it.each([
    ['post', '/admin/products'], ['patch', '/admin/products/p1'], ['patch', '/admin/products/p1/hide'],
    ['post', '/admin/categories'], ['patch', '/admin/categories/c1'], ['delete', '/admin/categories/c1'], ['post', '/admin/skus'],
  ] as const)('rejects guest and customer %s %s before writes', async (method, path) => {
    await request(app.getHttpServer())[method](`/api${path}`).send(input).expect(401);
    role = 'CUSTOMER';
    await request(app.getHttpServer())[method](`/api${path}`).set('Cookie', cookie()).send(input).expect(403);
    expect(prisma.product.create).not.toHaveBeenCalled(); expect(prisma.category.deleteMany).not.toHaveBeenCalled();
  });
  it('creates a Product without creating a SKU', async () => {
    prisma.product.create.mockResolvedValue({ id: 'p1', ...input });
    await request(app.getHttpServer()).post('/api/admin/products').set('Cookie', cookie()).send(input).expect(201);
    expect(prisma.product.create.mock.calls[0][0].data).not.toHaveProperty('skus');
  });
  it('edits product metadata without modifying SKU prices or historical orders', async () => {
    prisma.product.update.mockResolvedValue({ id: 'p1', ...input, description: 'Mới' });
    await request(app.getHttpServer()).patch('/api/admin/products/p1').set('Cookie', cookie()).send({ description: 'Mới', scenarios: ['PICNIC'] }).expect(200);
    const data = prisma.product.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('skus'); expect(data).not.toHaveProperty('orderItems');
    expect(data.scenarios).toEqual({ set: ['PICNIC'] });
  });
  it.each([{ slug: '' }, { slug: 'Bad Slug' }, { name: ' ' }, { categoryId: '' }, { scenarios: ['INVALID'] }, { status: 'DELETED' }, { status: null }, { scenarios: null }, { isFeatured: null }])('rejects invalid create data %j', async override => {
    await request(app.getHttpServer()).post('/api/admin/products').set('Cookie', cookie()).send({ ...input, ...override }).expect(400);
    expect(prisma.product.create).not.toHaveBeenCalled();
  });
  it.each([{ slug: null }, { name: ' ' }, { categoryId: null }, { slug: 'bad_slug' }, { status: null }, { scenarios: null }, { isFeatured: null }])('rejects invalid patch data %j', async body => {
    await request(app.getHttpServer()).patch('/api/admin/products/p1').set('Cookie', cookie()).send(body).expect(400);
    expect(prisma.product.update).not.toHaveBeenCalled();
  });
  it.each([['P2002', 409], ['P2003', 400]] as const)('maps %s without a second partial write', async (code, status) => {
    prisma.product.create.mockRejectedValue({ code });
    await request(app.getHttpServer()).post('/api/admin/products').set('Cookie', cookie()).send(input).expect(status);
    expect(prisma.product.create).toHaveBeenCalledTimes(1); expect(prisma.product.update).not.toHaveBeenCalled();
  });
  it('deletes only an empty category with an atomic relation predicate', async () => {
    prisma.category.deleteMany.mockResolvedValue({ count: 1 });
    await request(app.getHttpServer()).delete('/api/admin/categories/c1').set('Cookie', cookie()).expect(200, { id: 'c1' });
    expect(prisma.category.deleteMany).toHaveBeenCalledWith({ where: { id: 'c1', products: { none: {} } } });
    expect(prisma.product.update).not.toHaveBeenCalled();
  });
  it('returns 409 for linked products including inactive ones', async () => {
    prisma.category.deleteMany.mockResolvedValue({ count: 0 }); prisma.category.findUnique.mockResolvedValue({ id: 'c1' });
    const result = await request(app.getHttpServer()).delete('/api/admin/categories/c1').set('Cookie', cookie()).expect(409);
    expect(result.body.message).toContain('đã ẩn');
  });
  it('returns 404 if the category was already deleted', async () => {
    prisma.category.deleteMany.mockResolvedValue({ count: 0 }); prisma.category.findUnique.mockResolvedValue(null);
    await request(app.getHttpServer()).delete('/api/admin/categories/missing').set('Cookie', cookie()).expect(404);
  });
  it('returns 409 on a concurrent FK violation without deleting products', async () => {
    prisma.category.deleteMany.mockRejectedValue({ code: 'P2003' });
    await request(app.getHttpServer()).delete('/api/admin/categories/c1').set('Cookie', cookie()).expect(409);
    expect(prisma.product.update).not.toHaveBeenCalled();
  });
});
