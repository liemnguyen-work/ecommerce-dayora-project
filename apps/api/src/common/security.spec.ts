/** Kiểm tra chính sách nguồn truy cập, giới hạn đăng nhập, dữ liệu gửi lên và cách ẩn chi tiết lỗi máy chủ. */

import 'reflect-metadata';
import {
    Body,
    Controller,
    Get,
    Post,
    UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach,
} from 'vitest';
import request from 'supertest';

class SecurityTestDto {
    @IsString()
    name!: string;
}

@Controller('security-test')
class SecurityTestController {
    /** Trả phản hồi thành công để kiểm tra các tiêu đề bảo mật và quyền truy cập khác nguồn. */
    @Get()
    health() {
        return { ok: true };
    }

    /** Trả dữ liệu đã qua xác thực để phân biệt yêu cầu hợp lệ với yêu cầu thừa trường hoặc quá lớn. */
    @Post()
    create(@Body() dto: SecurityTestDto) {
        return dto;
    }

    /** Chủ động phát sinh lỗi nội bộ để kiểm tra phản hồi công khai không lộ nguyên nhân kỹ thuật. */
    @Get('error')
    error() {
        throw new Error('PRIVATE_SQL_ERROR');
    }
}

describe('Security - PRJ-P5-BD2-2', () => {
    beforeEach(() => {
        vi.stubEnv('DISABLE_RATE_LIMIT', '0');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });
    it('header bảo mật, CORS chỉ origin cho phép', async () => {
        const { configureSecurity } = await import('./security.js');

        const moduleRef = await Test.createTestingModule({
            controllers: [SecurityTestController],
        }).compile();

        const app = moduleRef.createNestApplication({
            bodyParser: false,
        });

        try {
            configureSecurity(app, true, 'http://localhost:5173');

            await app.init();

            const response = await request(app.getHttpServer())
                .get('/security-test')
                .set('Origin', 'http://localhost:5173')
                .expect(200);

            expect(response.headers['x-content-type-options']).toBe('nosniff');
            expect(response.headers['x-frame-options']).toBe('DENY');
            expect(response.headers['referrer-policy'])
                .toBe('strict-origin-when-cross-origin');

            expect(response.headers['cross-origin-resource-policy'])
                .toBe('same-site');

            expect(response.headers['strict-transport-security'])
                .toBe('max-age=31536000; includeSubDomains');

            expect(response.headers['x-powered-by']).toBeUndefined();

            expect(response.headers['access-control-allow-origin'])
                .toBe('http://localhost:5173');

            expect(response.headers['access-control-allow-credentials'])
                .toBe('true');

            const blocked = await request(app.getHttpServer())
                .get('/security-test')
                .set('Origin', 'https://untrusted.example');

            expect(blocked.headers['access-control-allow-origin'])
                .toBeUndefined();
        } finally {
            await app.close();
        }
    });

    it('5 lần sai, lần thứ 6 trả 429 và Retry-After', async () => {
        const { AuthRateLimit } = await import('./auth-rate-limit.js');

        const rateLimit = new AuthRateLimit();

        const req = {
            ip: '127.0.0.1',
        } as import('express').Request;

        const res = {
            setHeader: vi.fn(),
        } as unknown as import('express').Response;

        const action = vi.fn(async () => {
            throw new UnauthorizedException('Sai mật khẩu');
        });

        const email = 'customer@example.com';

        for (let i = 0; i < 5; i++) {
            await expect(
                rateLimit.run(req, res, email, action),
            ).rejects.toBeInstanceOf(UnauthorizedException);
        }
        await expect(
            rateLimit.run(req, res, email, action),
        ).rejects.toMatchObject({
            status: 429,
        });

        expect(res.setHeader).toHaveBeenCalledWith(
            'Retry-After',
            expect.any(String),
        );

        expect(action).toHaveBeenCalledTimes(5);
    });
    it('đăng nhập đúng xóa bộ đếm sai', async () => {
  const { AuthRateLimit } = await import('./auth-rate-limit.js');

  const rateLimit = new AuthRateLimit();

  const req = {
    ip: '127.0.0.1',
  } as import('express').Request;

  const res = {
    setHeader: vi.fn(),
  } as unknown as import('express').Response;

  const email = 'customer@example.com';

  const action = vi.fn(async () => {
    throw new UnauthorizedException('Sai mật khẩu');
  });

  for (let i = 0; i < 4; i++) {
    await expect(
      rateLimit.run(req, res, email, action),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  }

  const success = vi.fn(async () => ({ ok: true }));

  await expect(
    rateLimit.run(req, res, email, success),
  ).resolves.toEqual({ ok: true });

  for (let i = 0; i < 5; i++) {
    await expect(
      rateLimit.run(req, res, email, action),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  }

  await expect(
    rateLimit.run(req, res, email, action),
  ).rejects.toMatchObject({
    status: 429,
  });

  expect(action).toHaveBeenCalledTimes(9);
});

    it('từ chối trường thừa và body lớn', async () => {
        const { configureSecurity } = await import('./security.js');

        const moduleRef = await Test.createTestingModule({
            controllers: [SecurityTestController],
        }).compile();

        const app = moduleRef.createNestApplication({
            bodyParser: false,
        });

        try {
            configureSecurity(app, true, 'http://localhost:5173');

            await app.init();

            await request(app.getHttpServer())
                .post('/security-test')
                .send({
                    name: 'Chau',
                    extra: true,
                })
                .expect(400);

            await request(app.getHttpServer())
                .post('/security-test')
                .send({
                    name: 'a'.repeat(110 * 1024),
                })
                .expect(413);
        } finally {
            await app.close();
        }
    });

    // PRJ-P6-BD2-2.5 (#713)
    it('JSON không hợp lệ trả 400 thay vì 500', async () => {
        const { configureSecurity } = await import('./security.js');

        const moduleRef = await Test.createTestingModule({
            controllers: [SecurityTestController],
        }).compile();

        const app = moduleRef.createNestApplication({
            bodyParser: false,
        });

        try {
            configureSecurity(app, true, 'http://localhost:5173');

            await app.init();

            const response = await request(app.getHttpServer())
                .post('/security-test')
                .set('Content-Type', 'application/json')
                .send('{"name":"PRIVATE_JSON_MARKER",}')
                .expect(400);

            expect(response.body).toEqual({
                statusCode: 400,
                message: 'JSON không hợp lệ',
            });

            expect(response.text).not.toContain(
                'PRIVATE_JSON_MARKER',
            );

            expect(response.body).not.toHaveProperty('stack');

            await request(app.getHttpServer())
                .post('/security-test')
                .send({ name: 'Chau' })
                .expect(201);
        } finally {
            await app.close();
        }
    });
    it('lỗi 500 không tiết lộ chi tiết và stack', async () => {
        const { configureSecurity } = await import('./security.js');

        const moduleRef = await Test.createTestingModule({
            controllers: [SecurityTestController],
        }).compile();

        const app = moduleRef.createNestApplication({
            bodyParser: false,
        });

        try {
            configureSecurity(app, true, 'http://localhost:5173');

            await app.init();

            const response = await request(app.getHttpServer())
                .get('/security-test/error')
                .expect(500);

            expect(response.body).toEqual({
                statusCode: 500,
                message: 'Lỗi máy chủ',
            });

            expect(response.text).not.toContain('PRIVATE_SQL_ERROR');
            expect(response.body).not.toHaveProperty('stack');
        } finally {
            await app.close();
        }
    });
});
