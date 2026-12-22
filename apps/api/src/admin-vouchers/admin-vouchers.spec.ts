/** Kiểm tra quyền quản trị mã giảm giá, giới hạn lượt dùng và đường dẫn nội bộ của chương trình ưu đãi. */

import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guard.js';

const base = {
  id: 'voucher-a', code: 'DAYORA10', description: 'Giảm giá 10%', isActive: true,
  startsAt: new Date('2026-01-01T00:00:00Z'),
  endsAt: new Date('2027-01-01T00:00:00Z'),
  percentOff: 10, amountOff: null, maxDiscount: null,
  minOrderValue: 0, usageLimit: 10, perUserLimit: 1,
};

/** Tạo các truy vấn giả lập để quan sát việc đọc và cập nhật mã giảm giá trong cùng giao dịch. */
function fixture() {
  const tx = {
    voucher: {
      findUnique: vi.fn().mockResolvedValue(base),
      create: vi.fn().mockResolvedValue(base),
      update: vi.fn().mockResolvedValue(base),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findMany: vi.fn().mockResolvedValue([{ ...base, _count: { usages: 0 } }]),
      count: vi.fn().mockResolvedValue(1),
    },
    voucherUsage: { count: vi.fn().mockResolvedValue(0) },
    promotion: {
      findUnique: vi.fn().mockResolvedValue({ id: 'promo-a', title: 'Ưu đãi', imageUrl: '/banner.jpg', linkUrl: '/products', isActive: true }),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'promo-a', ...data })),
      update: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'promo-a', ...data })),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'voucher-a' }]),
  };
  return { ...tx, $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)) };
}

/** Trả dịch vụ cùng đối tượng Prisma giả lập để đối chiếu những trường thực sự được ghi. */
async function voucherService() {
  const { AdminVouchersService } = await import('./admin-vouchers.service.js');
  const prisma = fixture();
  return { prisma, service: new AdminVouchersService(prisma as never) };
}

describe('Admin vouchers và promotions - PRJ-P2-BD1-3', () => {
  it('updates voucher fields through PATCH endpoint', async () => {
    const { AdminVouchersController } = await import(
      './admin-vouchers.controller.js'
    );

    const { AdminVouchersService } = await import(
      './admin-vouchers.service.js'
    );

    const input = {
      description: 'Ưu đãi picnic mới',
      usageLimit: 100,
      perUserLimit: 2,
      startsAt: '2026-12-01T00:00:00Z',
      endsAt: '2027-06-30T17:00:00Z',
      minOrderValue: 300000,
      maxDiscount: 50000,
    };

    const update = vi.fn().mockResolvedValue({
      ...base,
      ...input,
    });

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminVouchersController],
      providers: [
        RolesGuard,
        {
          provide: AdminVouchersService,
          useValue: { update },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        // Cho phép quản trị viên thử cập nhật mã qua HTTP mà không cần tạo phiên đăng nhập.
        canActivate: (ctx: {
          switchToHttp: () => {
            getRequest: () => {
              user: { role: string };
            };
          };
        }) => {
          ctx.switchToHttp().getRequest().user = {
            role: 'ADMIN',
          };

          return true;
        },
      })
      .compile();

    const app = moduleRef.createNestApplication();

    app.setGlobalPrefix('api');
    await app.init();

    try {
      const response = await request(app.getHttpServer())
        .patch('/api/admin/vouchers/voucher-a')
        .send(input)
        .expect(200);

      expect(response.body.description).toBe(
        input.description,
      );

      expect(update).toHaveBeenCalledWith(
        'voucher-a',
        expect.objectContaining(input),
      );
    } finally {
      await app.close();
    }
  });

  it('rejects invalid and forbidden voucher update fields', async () => {
    const { AdminVouchersController } = await import(
      './admin-vouchers.controller.js'
    );

    const { AdminVouchersService } = await import(
      './admin-vouchers.service.js'
    );

    const update = vi.fn();

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminVouchersController],
      providers: [
        RolesGuard,
        {
          provide: AdminVouchersService,
          useValue: { update },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        // Gắn vai trò quản trị để xác định yêu cầu bị từ chối do dữ liệu sai thay vì thiếu quyền.
        canActivate: (ctx: {
          switchToHttp: () => {
            getRequest: () => {
              user: { role: string };
            };
          };
        }) => {
          ctx.switchToHttp().getRequest().user = {
            role: 'ADMIN',
          };

          return true;
        },
      })
      .compile();

    const app = moduleRef.createNestApplication();

    app.setGlobalPrefix('api');
    await app.init();

    try {
      for (const input of [
        { code: 'NEWCODE' },
        { usedCount: 0 },
        { percentOff: 50 },
        { amountOff: 100000 },
        { isActive: false },
        { usageLimit: -1 },
        { usageLimit: 2147483648 },
        { perUserLimit: 1.5 },
        { minOrderValue: -100 },
        { maxDiscount: -1 },
        { description: '' },
        { description: '   ' },
        { description: null },
        { startsAt: null },
        { endsAt: null },
        { endsAt: 'invalid-date' },
      ]) {
        await request(app.getHttpServer())
          .patch('/api/admin/vouchers/voucher-a')
          .send(input)
          .expect(400);
      }

      expect(update).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('requires admin role for voucher updates', async () => {
    const { AdminVouchersController } = await import(
      './admin-vouchers.controller.js'
    );

    const { AdminVouchersService } = await import(
      './admin-vouchers.service.js'
    );

    const update = vi.fn();

    const moduleRef = await Test.createTestingModule({
      controllers: [AdminVouchersController],
      providers: [
        RolesGuard,
        {
          provide: AdminVouchersService,
          useValue: { update },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        // Mô phỏng khách đã đăng nhập nhưng không có quyền sửa mã giảm giá.
        canActivate: (ctx: {
          switchToHttp: () => {
            getRequest: () => {
              user: { role: string };
            };
          };
        }) => {
          ctx.switchToHttp().getRequest().user = {
            role: 'CUSTOMER',
          };

          return true;
        },
      })
      .compile();

    const app = moduleRef.createNestApplication();

    app.setGlobalPrefix('api');
    await app.init();

    try {
      await request(app.getHttpServer())
        .patch('/api/admin/vouchers/voucher-a')
        .send({ description: 'Mô tả mới' })
        .expect(403);

      expect(update).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('updates voucher limits, description, dates and thresholds', async () => {
    const { prisma, service } = await voucherService();

    await service.update('voucher-a', {
      description: '  Ưu đãi mới  ',
      usageLimit: 100,
      perUserLimit: 2,
      startsAt: '2026-12-01T00:00:00Z',
      endsAt: '2027-06-30T17:00:00Z',
      minOrderValue: 300000,
      maxDiscount: 50000,
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);

    expect(prisma.voucher.update).toHaveBeenCalledWith({
      where: { id: 'voucher-a' },
      data: expect.objectContaining({
        description: 'Ưu đãi mới',
        usageLimit: 100,
        perUserLimit: 2,
        startsAt: new Date('2026-12-01T00:00:00Z'),
        endsAt: new Date('2027-06-30T17:00:00Z'),
        minOrderValue: 300000,
        maxDiscount: 50000,
      }),
    });
  });

  it('preserves omitted voucher fields', async () => {
    const { prisma, service } = await voucherService();

    await service.update('voucher-a', {
      description: 'Mô tả mới',
    });

    expect(prisma.voucher.update).toHaveBeenCalledWith({
      where: { id: 'voucher-a' },
      data: {
        description: 'Mô tả mới',
      },
    });
  });

  it('allows clearing nullable voucher limits and thresholds', async () => {
    const { prisma, service } = await voucherService();

    const input = {
      usageLimit: null,
      perUserLimit: null,
      minOrderValue: null,
      maxDiscount: null,
    };

    await service.update('voucher-a', input);

    expect(prisma.voucher.update).toHaveBeenCalledWith({
      where: { id: 'voucher-a' },
      data: input,
    });
  });

  it('rejects invalid voucher date ranges', async () => {
    const { prisma, service } = await voucherService();

    for (const input of [
      { endsAt: '2025-12-31T00:00:00Z' },
      { startsAt: '2027-02-01T00:00:00Z' },
      { endsAt: '2026-01-01T00:00:00Z' },
      { endsAt: 'invalid-date' },
    ]) {
      await expect(
        service.update('voucher-a', input),
      ).rejects.toMatchObject({
        status: 400,
      });
    }

    expect(prisma.voucher.update).not.toHaveBeenCalled();
  });

  it('rejects empty voucher descriptions', async () => {
    const { prisma, service } = await voucherService();

    for (const description of ['', '   ']) {
      await expect(
        service.update('voucher-a', { description }),
      ).rejects.toMatchObject({
        status: 400,
      });
    }

    expect(prisma.voucher.update).not.toHaveBeenCalled();
  });

  it('returns 404 when updating a missing voucher', async () => {
    const { prisma, service } = await voucherService();

    prisma.voucher.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.update('missing', {
        description: 'Mô tả mới',
      }),
    ).rejects.toMatchObject({
      status: 404,
    });

    expect(prisma.voucher.update).not.toHaveBeenCalled();
  });

  it('rejects invalid voucher limits and thresholds', async () => {
    const { prisma, service } = await voucherService();

    for (const input of [
      { usageLimit: -1 },
      { usageLimit: 2147483648 },
      { perUserLimit: -1 },
      { perUserLimit: 1.5 },
      { minOrderValue: -1 },
      { maxDiscount: -1 },
    ]) {
      await expect(
        service.update('voucher-a', input),
      ).rejects.toMatchObject({
        status: 400,
      });
    }

    expect(prisma.voucher.update).not.toHaveBeenCalled();
  });

  it('preserves voucher activation updates', async () => {
    const { prisma, service } = await voucherService();

    await service.update('voucher-a', {
      isActive: false,
    });

    expect(prisma.voucher.update).toHaveBeenCalledWith({
      where: { id: 'voucher-a' },
      data: {
        isActive: false,
      },
    });
  });
  it('khách bị chặn cả hai route', async () => {
    const { AdminVouchersController } = await import('./admin-vouchers.controller.js');
    const { AdminVouchersService } = await import('./admin-vouchers.service.js');
    const { AdminPromotionsController } = await import('../promotions/admin-promotions.controller.js');
    const { AdminPromotionsService } = await import('../promotions/admin-promotions.service.js');
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminVouchersController, AdminPromotionsController],
      providers: [
        RolesGuard,
        { provide: AdminVouchersService, useValue: { list: vi.fn() } },
        { provide: AdminPromotionsService, useValue: { list: vi.fn() } },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      // Gắn vai trò khách hàng cho cả hai yêu cầu quản trị mã giảm giá và chương trình ưu đãi.
      .useValue({ canActivate: (ctx: { switchToHttp: () => { getRequest: () => { user: { role: string } } } }) => {
        ctx.switchToHttp().getRequest().user = { role: 'CUSTOMER' };
        return true;
      } })
      .compile();
    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    try {
      await request(app.getHttpServer()).get('/api/admin/vouchers').expect(403);
      await request(app.getHttpServer()).get('/api/admin/promotions').expect(403);
    } finally {
      await app.close();
    }
  });

  it('tạo voucher và báo trùng mã 409', async () => {
    const { prisma, service } = await voucherService();
    await expect(service.create(base)).resolves.toMatchObject({ code: 'DAYORA10' });
    prisma.voucher.create.mockRejectedValueOnce({ code: 'P2002' });
    await expect(service.create(base)).rejects.toMatchObject({ status: 409, message: 'Mã voucher đã tồn tại' });
  });

  it('chuẩn hóa mã trước khi kiểm tra trùng và từ chối mức giảm 0', async () => {
    const { prisma, service } = await voucherService();
    prisma.voucher.create.mockRejectedValueOnce({ code: 'P2002' });
    await expect(service.create({ ...base, code: ' dayora10 ' })).rejects.toMatchObject({ status: 409 });
    expect(prisma.voucher.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ code: 'DAYORA10' }) }));
    prisma.voucher.create.mockClear();
    await expect(service.create({ ...base, percentOff: 0 })).rejects.toMatchObject({ status: 400 });
    await expect(service.create({ ...base, percentOff: null, amountOff: 0 })).rejects.toMatchObject({ status: 400 });
    expect(prisma.voucher.create).not.toHaveBeenCalled();
  });

  it('không hạ giới hạn dưới lượt dùng kể cả khi có thay đổi đồng thời', async () => {
    const { prisma, service } = await voucherService();
    prisma.voucherUsage.count.mockResolvedValue(5);
    await expect(service.update('voucher-a', { usageLimit: 4 })).rejects.toMatchObject({ status: 400 });
    expect(prisma.voucher.update).not.toHaveBeenCalled();
    expect(prisma.voucher.updateMany).not.toHaveBeenCalled();
  });

  it('bật tắt voucher và lọc trạng thái', async () => {
    const { prisma, service } = await voucherService();
    await service.update('voucher-a', { isActive: false });
    expect(prisma.$transaction.mock.calls.length + prisma.voucher.update.mock.calls.length + prisma.voucher.updateMany.mock.calls.length).toBeGreaterThan(0);
    await service.list({ status: 'disabled', page: 1 });
    expect(prisma.voucher.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ isActive: false }),
      take: 20,
    }));
  });

  it('tạo, sửa và bật tắt khuyến mãi với link nội bộ', async () => {
    const { AdminPromotionsService } = await import('../promotions/admin-promotions.service.js');
    const prisma = fixture();
    const service = new AdminPromotionsService(prisma as never);
    await expect(service.create({ title: 'Ưu đãi', imageUrl: '/banner.jpg', linkUrl: '/products' })).resolves.toMatchObject({ linkUrl: '/products' });
    await expect(service.update('promo-a', { isActive: false })).resolves.toMatchObject({ isActive: false });
    for (const linkUrl of ['https://evil.example', '//evil.example']) {
      await expect(service.create({ title: 'Ưu đãi', imageUrl: '/banner.jpg', linkUrl })).rejects.toMatchObject({ status: 400 });
    }
  });
});
