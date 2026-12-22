/** Kiểm tra bộ xác thực đọc đúng cookie đã ký giữa nhiều cookie và nạp tài khoản còn hoạt động. */

import 'reflect-metadata';
import { Controller, Get, Module, Req, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard, type AuthRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const activeUser = { id: 'qa-user', email: 'customer@example.test', fullName: 'QA Customer', phone: null, role: 'CUSTOMER', isActive: true, createdAt: new Date('2026-01-01T00:00:00Z') };
const findUnique = vi.fn().mockResolvedValue(activeUser);

@Controller('guard-check')
class GuardCheckController {
  /** Trả danh tính do bộ xác thực gắn vào yêu cầu để đối chiếu với tài khoản thử. */
  @Get()
  @UseGuards(JwtAuthGuard)
  current(@Req() req: AuthRequest) { return req.user; }
}

@Module({
  controllers: [GuardCheckController],
  providers: [JwtAuthGuard, AuthService,
    { provide: PrismaService, useValue: { user: { findUnique } } },
    // Cung cấp khóa ký riêng cho ca thử để không phụ thuộc vào cấu hình của máy.
    { provide: ConfigService, useValue: { get: () => 'local-test-secret' } },
  ],
})
class GuardCheckModule {}

describe('active account cookie guard', () => {
  it('accepts a valid signed cookie among other cookies and loads the current user', async () => {
    const module = await Test.createTestingModule({ imports: [GuardCheckModule] }).compile();
    const app = module.createNestApplication();
    await app.init();
    try {
      const token = app.get(AuthService).signToken(activeUser.id);
      const response = await request(app.getHttpServer()).get('/guard-check')
        .set('Cookie', `other=1; access_token=${token}; another=2`).expect(200);
      expect(response.body).toMatchObject({ id: activeUser.id, email: activeUser.email, role: activeUser.role, isActive: true });
      expect(response.body).not.toHaveProperty('passwordHash');
      expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: activeUser.id } }));
      await request(app.getHttpServer()).get('/guard-check').set('Cookie', 'other=1').expect(401);
    } finally {
      await app.close();
    }
  });
});
