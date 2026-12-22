/** Kiểm tra quyền quản trị và từ chối điểm ngoài khoảng 1 đến 5, nhận xét rỗng hoặc chứa thẻ script. */

import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guard.js';

describe('HTTP đánh giá sau mua', () => {
  it('rating ngoài khoảng trả 400 và khách gọi admin trả 403', async () => {
    const { ReviewsController } = await import('./reviews.controller.js');
    const { ReviewsService } = await import('./reviews.service.js');
    const service = { create: vi.fn().mockResolvedValue({ id: 'review-1' }), list: vi.fn(), reviewable: vi.fn() };
    // Hàm canActivate gắn vai trò khách hàng cho cả yêu cầu đánh giá và yêu cầu đọc danh sách đánh giá của quản trị viên.
    const module = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [{ provide: ReviewsService, useValue: service }, RolesGuard],
    }).overrideGuard(JwtAuthGuard).useValue({ canActivate: (ctx: { switchToHttp: () => { getRequest: () => { user: { id: string; role: string } } } }) => {
      ctx.switchToHttp().getRequest().user = { id: 'user-1', role: 'CUSTOMER' };
      return true;
    } }).compile();
    const app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    try {
      for (const rating of [0, 6]) {
        await request(app.getHttpServer()).post('/api/reviews').send({ orderId: 'order-1', productId: 'product-1', rating }).expect(400);
      }
      for (const comment of ['', '   ']) {
        await request(app.getHttpServer()).post('/api/reviews').send({ orderId: 'order-1', productId: 'product-1', rating: 5, comment }).expect(400);
      }
      for (const comment of ["<script type='application/json'>{}</script>", '<SCRIPT>alert(1)</SCRIPT>', '<  ScRiPt  type="text/javascript">x</script>', 'text\n<script >x</script>']) {
        await request(app.getHttpServer()).post('/api/reviews').send({ orderId: 'order-1', productId: 'product-1', rating: 5, comment }).expect(400);
      }
      expect(service.create).not.toHaveBeenCalled();
      await request(app.getHttpServer()).post('/api/reviews').send({ orderId: 'order-1', productId: 'product-1', rating: 5 }).expect(201);
      await request(app.getHttpServer()).post('/api/reviews').send({ orderId: 'order-1', productId: 'product-1', rating: 5, comment: 'Good' }).expect(201);
      await request(app.getHttpServer()).get('/api/admin/reviews').expect(403);
    } finally {
      await app.close();
    }
  });
});
