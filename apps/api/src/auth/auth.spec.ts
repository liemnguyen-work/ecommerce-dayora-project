/** Kiểm tra đăng ký, xác thực mật khẩu, phiên đăng nhập, phân quyền và đăng nhập qua OAuth. */

import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import { ConflictException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Reflector } from '@nestjs/core';
import { describe, it, expect, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword, verifyPassword } from './password.js';
import * as passwordModule from './password.js';
import { AuthService } from './auth.service.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { JwtAuthGuard, RolesGuard } from './auth.guard.js';

const configGia = {
  get: vi.fn().mockReturnValue('khoa-gia-dung-cho-test'),
} as unknown as ConfigService;

describe('Auth', () => {
  it('allows admin roles and rejects unauthenticated users', () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const request: { user?: { role: string } } = { user: { role: 'ADMIN' } };
    // Mô phỏng yêu cầu HTTP và hai nơi khai báo quyền là phương thức và lớp của bộ điều khiển.
    const context = { switchToHttp: () => ({ getRequest: () => request }), getHandler: () => ({}), getClass: () => ({}) } as unknown as ExecutionContext;
    expect(guard.canActivate(context)).toBe(true);
    delete request.user;
    expect(guard.canActivate(context)).toBe(false);
  });

  it('registers successfully without returning a password hash', async () => {
    const user = { id: 'u1', email: 'user@example.com', fullName: 'Hoan', phone: null, role: 'CUSTOMER', isActive: true, createdAt: new Date() };
    const prisma = { user: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue(user) } };
    const auth = new AuthService(prisma as unknown as PrismaService, configGia);
    const result = await auth.register({ email: user.email, password: 'MatKhau123', fullName: 'Hoan' });
    expect(result).toEqual(user);
    expect(result).not.toHaveProperty('passwordHash');
    expect(prisma.user.create.mock.calls[0][0].select).not.toHaveProperty('passwordHash');
  });

  it('rejects a token with an unsupported algorithm and malformed token', () => {
    const auth = new AuthService({} as PrismaService, configGia);
    const [header, payload] = auth.signToken('u1').split('.');
    expect(header).toBeTruthy();
    const otherHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const signature = createHmac('sha256', 'khoa-gia-dung-cho-test').update(`${otherHeader}.${payload}`).digest('base64url');
    expect(() => auth.verifyToken(`${otherHeader}.${payload}.${signature}`)).toThrow(UnauthorizedException);
    expect(() => auth.verifyToken('not-a-jwt')).toThrow(UnauthorizedException);
  });

  it('rejects inactive accounts when fetching the current user', async () => {
    const prisma = { user: { findUnique: vi.fn().mockResolvedValue({ id: 'u1', isActive: false }) } };
    const auth = new AuthService(prisma as unknown as PrismaService, configGia);
    await expect(auth.getUser('u1')).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('rejects overly long login and registration fields with 400', async () => {
    const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
    const login = { type: 'body' as const, metatype: LoginDto };
    const register = { type: 'body' as const, metatype: RegisterDto };
    const valid = { email: 'user@example.com', password: 'a'.repeat(128) };
    await expect(pipe.transform(valid, login)).resolves.toBeInstanceOf(LoginDto);
    await expect(pipe.transform({ ...valid, password: 'a'.repeat(129) }, login)).rejects.toMatchObject({ status: 400 });
    await expect(pipe.transform({ ...valid, password: 'a'.repeat(129), fullName: 'Hoan' }, register)).rejects.toMatchObject({ status: 400 });
    await expect(pipe.transform({ ...valid, fullName: 'a'.repeat(101) }, register)).rejects.toMatchObject({ status: 400 });
    await expect(pipe.transform({ ...valid, fullName: 'Hoan', phone: '1'.repeat(21) }, register)).rejects.toMatchObject({ status: 400 });
  });
  it('verifies a dummy hash when the email does not exist', async () => {
    const prismaGia = { user: { findUnique: vi.fn().mockResolvedValue(null) } };
    const auth = new AuthService(prismaGia as unknown as PrismaService, configGia);
    const spy = vi.spyOn(passwordModule, 'verifyPassword');
    try {
      await expect(auth.login({ email: 'missing@example.com', password: 'MatKhau123' }))
        .rejects.toThrow('Email hoặc mật khẩu không đúng');
      expect(spy).toHaveBeenCalledOnce();
      expect(spy).toHaveBeenCalledWith('MatKhau123', expect.any(String));
    } finally {
      spy.mockRestore();
    }
  });
  it('hashes with random salt and verifies passwords safely', async () => {
    const password = 'MatKhau123';
    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword(password, hash1)).toBe(true);
    expect(await verifyPassword('MatKhauSai', hash1)).toBe(false);
    expect(await verifyPassword(password, 'invalid')).toBe(false);
  });

  it('requires a secret and rejects expired or incorrectly signed tokens', async () => {
    const configKhongCoSecret = { get: vi.fn().mockReturnValue(undefined) };
    expect(() => new AuthService(
      {} as PrismaService,
      configKhongCoSecret as unknown as ConfigService,
    )).toThrow('JWT_SECRET is required');

    const auth = new AuthService({} as PrismaService, configGia);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      const token = auth.signToken('user-test-1');
      vi.setSystemTime(new Date('2026-01-09T00:00:00Z'));
      expect(() => auth.verifyToken(token)).toThrow(UnauthorizedException);
    } finally {
      vi.useRealTimers();
    }

    const configKhoaKhac = {
      get: vi.fn().mockReturnValue('mot-khoa-gia-khac'),
    } as unknown as ConfigService;
    const authKhoaKhac = new AuthService({} as PrismaService, configKhoaKhac);
    expect(() => auth.verifyToken(authKhoaKhac.signToken('user-test-1')))
      .toThrow(UnauthorizedException);

    const token = auth.signToken('user-test-1');
    const [header, , signature] = token.split('.');
    const payloadDaSua = Buffer.from(
      JSON.stringify({ sub: 'user-khac', exp: 9999999999 }),
    ).toString('base64url');
    expect(() => auth.verifyToken(`${header}.${payloadDaSua}.${signature}`))
      .toThrow(UnauthorizedException);
  });

  it('normalizes email and rejects duplicates including concurrent creates', async () => {
    const prismaGia = { user: { findUnique: vi.fn(), create: vi.fn() } };
    const auth = new AuthService(prismaGia as unknown as PrismaService, configGia);
    const dto = { email: '  User@Example.com ', password: 'MatKhau123', fullName: 'Hoan' };

    // Email đã tồn tại, kể cả khi khác chữ hoa/chữ thường.
    prismaGia.user.findUnique.mockResolvedValue({ id: 'user-1' });
    await expect(auth.register(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prismaGia.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'user@example.com' },
    });
    expect(prismaGia.user.create).not.toHaveBeenCalled();

    // Mô phỏng yêu cầu khác vừa tạo email trước khi lệnh create hoàn thành.
    prismaGia.user.findUnique.mockResolvedValue(null);
    prismaGia.user.create.mockRejectedValue({ code: 'P2002' });
    await expect(auth.register(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prismaGia.user.create).toHaveBeenCalled();
  });

  it('validates DTO and lowercases email', async () => {
    const pipe = new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    const metadata = { type: 'body' as const, metatype: LoginDto };
    const dto = await pipe.transform(
      { email: '  User@Example.com ', password: 'MatKhau123' },
      metadata,
    ) as LoginDto;
    expect(dto.email).toBe('user@example.com');
    await expect(pipe.transform(
      { email: 'user@example.com', password: '1234567' },
      metadata,
    )).rejects.toMatchObject({ status: 400 });
  });

  it('rejects wrong credentials and locked users with the same message', async () => {
    const prismaGia = { user: { findUnique: vi.fn() } };
    const auth = new AuthService(prismaGia as unknown as PrismaService, configGia);
    const passwordHash = await hashPassword('MatKhau123');
    const dto = { email: 'user@example.com', password: 'MatKhau123' };
    const loiDangNhap = { message: 'Email hoặc mật khẩu không đúng', status: 401 };

    prismaGia.user.findUnique.mockResolvedValueOnce(null);
    await expect(auth.login(dto)).rejects.toMatchObject(loiDangNhap);

    prismaGia.user.findUnique.mockResolvedValueOnce({ isActive: true, passwordHash });
    await expect(auth.login({ ...dto, password: 'MatKhauSai' }))
      .rejects.toMatchObject(loiDangNhap);

    prismaGia.user.findUnique.mockResolvedValueOnce({ isActive: false, passwordHash });
    await expect(auth.login(dto)).rejects.toMatchObject(loiDangNhap);
  });

  it('authenticates cookie against active user and enforces admin roles', async () => {
    const user = { id: 'user-1', role: 'CUSTOMER', isActive: true };
    const authGia = {
      verifyToken: vi.fn().mockReturnValue(user.id),
      getUser: vi.fn().mockResolvedValue(user),
    };
    const jwtGuard = new JwtAuthGuard(authGia as unknown as AuthService);
    const request: { headers: { cookie?: string }; user?: typeof user } = {
      headers: { cookie: 'access_token=token-gia' },
    };
    const context = {
      // Chuyển sang ngữ cảnh HTTP để đọc yêu cầu có cookie của người dùng thử.
      switchToHttp: () => ({ getRequest: () => request }),
      // Thay phương thức xử lý bằng đối tượng rỗng khi không cần quyền riêng cho tuyến.
      getHandler: () => ({}),
      // Thay lớp điều khiển bằng đối tượng rỗng để hoàn chỉnh ngữ cảnh kiểm tra quyền.
      getClass: () => ({}),
    } as unknown as ExecutionContext;

    await expect(jwtGuard.canActivate(context)).resolves.toBe(true);
    expect(authGia.verifyToken).toHaveBeenCalledWith('token-gia');
    expect(authGia.getUser).toHaveBeenCalledWith(user.id);
    expect(request.user).toEqual(user);

    request.headers.cookie = undefined;
    await expect(jwtGuard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);

    const reflectorGia = {
      getAllAndOverride: vi.fn().mockReturnValue(['ADMIN']),
    } as unknown as Reflector;
    const rolesGuard = new RolesGuard(reflectorGia);
    expect(rolesGuard.canActivate(context)).toBe(false);
  });
});

// Kiểm tra đăng nhập OAuth với Supabase và Prisma giả lập, dùng dữ liệu xác thực thử riêng.
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach } from 'vitest';
import { AuthModule } from './auth.module.js';
import { ConfigService as RuntimeConfigService } from '@nestjs/config';
import { PrismaService as RuntimePrismaService } from '../prisma/prisma.service.js';

const oauthUser = { id: 'oauth-user', email: 'user@example.test', fullName: 'Test User', phone: null, role: 'CUSTOMER', isActive: true, createdAt: new Date('2026-01-01T00:00:00Z') };
const oauthIdentity = { email: ' User@Example.Test ', email_confirmed_at: '2026-01-01T00:00:00Z', user_metadata: { full_name: 'Test User' } };

describe('OAuth acceptance', () => {
  let app: INestApplication;
  let findUnique: ReturnType<typeof vi.fn>;
  let create: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;
  let values: Record<string, string>;
  beforeEach(async () => {
    values = { JWT_SECRET: 'oauth-test-secret', SUPABASE_URL: 'https://supabase.example.test', SUPABASE_ANON_KEY: 'public-test-key', NODE_ENV: 'test' };
    findUnique = vi.fn().mockResolvedValue(null);
    create = vi.fn().mockResolvedValue(oauthUser);
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(oauthIdentity), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [AuthModule] })
      .overrideProvider(RuntimePrismaService).useValue({ user: { findUnique, create } })
      // Đọc cấu hình OAuth của riêng ca đang chạy, tránh dùng thông tin xác thực thật.
      .overrideProvider(RuntimeConfigService).useValue({ get: (key: string) => values[key] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); });
  /** Tạo yêu cầu đăng nhập OAuth trên máy chủ thử để từng ca tự truyền dữ liệu xác thực. */
  const endpoint = (app: INestApplication) => request(app.getHttpServer()).post('/auth/oauth');

  it('validates the token DTO', async () => {
    for (const body of [{}, { accessToken: '' }, { accessToken: '   ' }, { accessToken: 123 }, { accessToken: 'x'.repeat(4097) }]) {
      await endpoint(app).send(body).expect(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('verifies the token and creates a public user with a random password', async () => {
    const response = await endpoint(app).send({ accessToken: 'valid-token' }).expect(201);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://supabase.example.test/auth/v1/user');
    expect(new Headers(options.headers).get('authorization')).toBe('Bearer valid-token');
    expect(new Headers(options.headers).get('apikey')).toBe('public-test-key');
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { email: 'user@example.test' } }));
    expect(create).toHaveBeenCalledOnce();
    const input = create.mock.calls[0][0];
    expect(input.data).toMatchObject({ email: 'user@example.test', fullName: 'Test User', passwordHash: expect.any(String) });
    expect(input.data.passwordHash).not.toBe('valid-token');
    expect(input.select).not.toHaveProperty('passwordHash');
    expect(response.body).toMatchObject({ id: oauthUser.id, email: oauthUser.email, role: 'CUSTOMER' });
    expect(response.body).not.toHaveProperty('passwordHash');
  });
  it('returns an existing user without creating one', async () => {
    findUnique.mockResolvedValue(oauthUser);
    const response = await endpoint(app).send({ accessToken: 'valid-token' }).expect(201);
    expect(response.body).toMatchObject({ id: oauthUser.id, email: oauthUser.email });
    expect(create).not.toHaveBeenCalled();
  });
  it('reads the user after a concurrent creation', async () => {
    findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(oauthUser);
    create.mockRejectedValueOnce({ code: 'P2002' });
    const response = await endpoint(app).send({ accessToken: 'valid-token' }).expect(201);
    expect(response.body.id).toBe(oauthUser.id);
    expect(findUnique).toHaveBeenCalledTimes(2);
  });
  it('rejects missing or unverified email', async () => {
    for (const identity of [{}, { email: '   ', email_confirmed_at: '2026-01-01' }, { email: 'user@example.test', email_confirmed_at: null }]) {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(identity), { status: 200 }));
      await endpoint(app).send({ accessToken: 'valid-token' }).expect(401);
    }
    expect(findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });
  it('rejects Supabase errors and network failures', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 401 })).mockResolvedValueOnce(new Response('', { status: 500 })).mockRejectedValueOnce(new TypeError('network error')).mockRejectedValueOnce(Object.assign(new Error('timeout'), { name: 'TimeoutError' })).mockResolvedValueOnce(new Response('{', { status: 200 }));
    for (let i = 0; i < 5; i++) await endpoint(app).send({ accessToken: 'invalid-token' }).expect(401);
    expect(findUnique).not.toHaveBeenCalled();
  });
  it('rejects missing configuration and locked users', async () => {
    values.SUPABASE_URL = '';
    await endpoint(app).send({ accessToken: 'valid-token' }).expect(503);
    expect(fetchMock).not.toHaveBeenCalled();
    values.SUPABASE_URL = 'https://supabase.example.test';
    values.SUPABASE_ANON_KEY = '';
    await endpoint(app).send({ accessToken: 'valid-token' }).expect(503);
    values.SUPABASE_ANON_KEY = 'public-test-key';
    findUnique.mockResolvedValue({ ...oauthUser, isActive: false });
    await endpoint(app).send({ accessToken: 'valid-token' }).expect(401);
    expect(create).not.toHaveBeenCalled();
  });
  it('sets the DAYORA session cookie after OAuth login', async () => {
    findUnique.mockResolvedValue(oauthUser);
    const response = await endpoint(app).send({ accessToken: 'valid-token' }).expect(201);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((cookie) => /^access_token=/.test(cookie) && /httponly/i.test(cookie))).toBe(true);
    expect(response.body).not.toHaveProperty('passwordHash');
  });
});
