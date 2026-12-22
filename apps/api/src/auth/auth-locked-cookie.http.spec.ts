/** Xác nhận tài khoản đã bị khóa không thể tiếp tục dùng cookie được cấp trước đó. */

import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthRateLimit } from './auth-rate-limit.js';
import { JwtAuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { hashPassword } from './password.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('locked account rejects an existing cookie', () => {
  it('token cũ của user bị khóa không còn truy cập được', async () => {
    const password = 'test-password-123';
    const user = { id: 'qa-user', email: 'customer@example.test', fullName: 'QA', phone: null, role: 'CUSTOMER', isActive: true, createdAt: new Date(), passwordHash: await hashPassword(password) };
    const findUnique = vi.fn().mockImplementation(async () => ({ ...user }));
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [AuthService, JwtAuthGuard, AuthRateLimit,
        { provide: PrismaService, useValue: { user: { findUnique } } },
        // Tách khóa ký thử khỏi các giá trị cấu hình khác khi xác minh cookie cũ.
        { provide: ConfigService, useValue: { get: (name: string) => name === 'JWT_SECRET' ? 'test-secret' : 'test' } },
      ],
    }).compile();
    const app = module.createNestApplication();
    await app.init();
    try {
      const login = await request(app.getHttpServer()).post('/auth/login').send({ email: user.email, password }).expect(201);
      const cookie = login.headers['set-cookie'];
      expect(cookie).toBeDefined();
      await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie).expect(200);
      user.isActive = false;
      const blocked = await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie).expect(401);
      expect(blocked.body).toMatchObject({ statusCode: 401, message: 'Phi\u00ean \u0111\u0103ng nh\u1eadp kh\u00f4ng h\u1ee3p l\u1ec7' });
      findUnique.mockResolvedValueOnce(null);
      await request(app.getHttpServer()).get('/auth/me').set('Cookie', cookie).expect(401);
    } finally {
      await app.close();
    }
  });
});
