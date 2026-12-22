/** Xác nhận khách đã đăng nhập vẫn bị chặn khi truy cập bộ quy tắc hoặc bảng thống kê quản trị. */

import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard, RolesGuard } from '../auth/auth.guard.js';

describe('Admin RuleSet và Dashboard - PRJ-P5-BD2-1', () => {
  it('khách bị từ chối cả RuleSet và dashboard', async () => {
    const { AdminRuleSetsController } = await import(
      './admin-rulesets.controller.js'
    );

    const { AdminRuleSetsService } = await import(
      './admin-rulesets.service.js'
    );

    const { AdminDashboardController } = await import(
      '../admin-dashboard/admin-dashboard.controller.js'
    );

    const { AdminDashboardService } = await import(
      '../admin-dashboard/admin-dashboard.service.js'
    );

    const ruleSetList = vi.fn().mockResolvedValue([]);
    const dashboard = vi.fn().mockResolvedValue({});

    const moduleRef = await Test.createTestingModule({
      controllers: [
        AdminRuleSetsController,
        AdminDashboardController,
      ],
      providers: [
        RolesGuard,
        {
          provide: AdminRuleSetsService,
          useValue: { list: ruleSetList },
        },
        {
          provide: AdminDashboardService,
          useValue: { dashboard },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        // Gắn vai trò khách hàng để kiểm tra phân quyền độc lập với xác thực JWT.
        canActivate: (ctx: {
          switchToHttp: () => {
            getRequest: () => {
              user: { id: string; role: string };
            };
          };
        }) => {
          ctx.switchToHttp().getRequest().user = {
            id: 'customer-a',
            role: 'CUSTOMER',
          };

          return true;
        },
      })
      .compile();

    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');

    try {
      await app.init();

      await request(app.getHttpServer())
        .get('/api/admin/rulesets')
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/admin/dashboard')
        .expect(403);

      expect(ruleSetList).not.toHaveBeenCalled();
      expect(dashboard).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });
});
