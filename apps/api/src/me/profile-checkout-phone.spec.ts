/** Kiểm tra hồ sơ và đơn hàng cùng chấp nhận số điện thoại hợp lệ với đầu số 0 hoặc +84. */

import 'reflect-metadata';
import { ValidationPipe, type ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { OrdersController } from '../orders/orders.controller.js';
import { OrdersService } from '../orders/orders.service.js';
import { CheckoutService } from '../orders/checkout.service.js';
import { MeController } from './me.controller.js';
import { MeService } from './me.service.js';

describe('profile phone and checkout', () => {
  it('accepts a saved phone number in checkout', async () => {
    const me = { updateProfile: vi.fn(async (_id: string, dto: { phone: string }) => dto) };
    const checkout = { create: vi.fn(async (_id: string, dto: { recipient: { phone: string } }) => ({ phone: dto.recipient.phone })) };
    // Hàm canActivate gắn cùng một tài khoản thử cho yêu cầu lưu số điện thoại và tạo đơn.
    const module = await Test.createTestingModule({
      controllers: [MeController, OrdersController],
      providers: [{ provide: MeService, useValue: me }, { provide: OrdersService, useValue: {} }, { provide: CheckoutService, useValue: checkout }],
    }).overrideGuard(JwtAuthGuard).useValue({ canActivate: (ctx: ExecutionContext) => { ctx.switchToHttp().getRequest<{ user: { id: string } }>().user = { id: 'u1' }; return true; } }).compile();
    const app = module.createNestApplication(); app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    try {
      for (const phone of ['0901234567', '+84901234567']) {
        const saved = await request(app.getHttpServer()).patch('/api/me/profile').send({ phone }).expect(200);
        const order = await request(app.getHttpServer()).post('/api/orders').send({ recipient: { name: 'Test', phone: saved.body.phone, address: 'Test', province: 'HCM', district: 'Phuong 1' }, expected: [{ skuId: 's1', unitPrice: 1 }], expectedTotal: 1 }).expect(201);
        expect(order.body.phone).toBe(phone);
      }
      await request(app.getHttpServer()).patch('/api/me/profile').send({ phone: '123456789' }).expect(400);
      await request(app.getHttpServer()).post('/api/orders').send({ recipient: { name: 'Test', phone: '123456789', address: 'Test', province: 'HCM' }, expected: [{ skuId: 's1', unitPrice: 1 }], expectedTotal: 1 }).expect(400);
    } finally { await app.close(); }
  });
});
