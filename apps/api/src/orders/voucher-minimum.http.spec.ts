/** Kiểm tra API xem trước trả đúng mã giảm giá, mức tối thiểu và số tiền còn thiếu. */

import 'reflect-metadata';
import { ValidationPipe, type ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { CartService } from '../cart/cart.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { CheckoutService } from './checkout.service.js';

describe('voucher minimum preview HTTP', () => {
  it('returns the voucher code, missing amount and structured error', async () => {
    const sku = { id: 'sku-a', price: 298000, salePrice: null, effectivePrice: 298000, stock: 10, reserved: 0, status: 'ACTIVE', product: { status: 'ACTIVE' } };
    const prisma = {
      voucher: { findUnique: vi.fn().mockResolvedValue({ id: 'v1', code: 'DAYORA10', isActive: true, startsAt: new Date('2020-01-01'), endsAt: new Date('2099-01-01'), usageLimit: 100, perUserLimit: 5, minOrderValue: 300000, percentOff: 10, amountOff: null, maxDiscount: null }) },
      voucherUsage: { count: vi.fn().mockResolvedValue(0) },
      shippingRate: { findUnique: vi.fn().mockResolvedValue({ fee: 30000, freeFromValue: 500000 }) },
    };
    const cart = { get: vi.fn().mockResolvedValue({ subtotal: 298000, warnings: [], items: [{ id: 'i1', skuId: 'sku-a', quantity: 1, sku, lineTotal: 298000 }] }) };
    const module = await Test.createTestingModule({ controllers: [OrdersController], providers: [OrdersService, { provide: CheckoutService, useValue: {} }, { provide: PrismaService, useValue: prisma }, { provide: CartService, useValue: cart }] })
      // Hàm canActivate gắn tài khoản thử để dịch vụ tra điều kiện sử dụng mã theo khách.
      .overrideGuard(JwtAuthGuard).useValue({ canActivate: (ctx: ExecutionContext) => { ctx.switchToHttp().getRequest<{ user: { id: string } }>().user = { id: 'test-user' }; return true; } }).compile();
    const app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    try {
      const response = await request(app.getHttpServer()).post('/api/orders/preview').send({ voucherCode: 'DAYORA10' }).expect(201);
      expect(response.body.voucher).toMatchObject({ valid: false, code: 'DAYORA10', minOrder: 300000, missing: 2000, error: { code: 'VOUCHER_MINIMUM', minOrder: 300000, missing: 2000 }, reason: 'Cần thêm 2.000 ₫ để dùng mã DAYORA10' });
    } finally { await app.close(); }
  });
});
