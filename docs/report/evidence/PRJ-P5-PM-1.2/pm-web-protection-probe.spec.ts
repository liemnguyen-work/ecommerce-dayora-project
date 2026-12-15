import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { Body, Controller, Logger, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthController } from '../auth/auth.controller.js';
import { AuthService } from '../auth/auth.service.js';
import { JwtAuthGuard } from '../auth/auth.guard.js';
import { AuthRateLimit } from './auth-rate-limit.js';
import { configureSecurity } from './security.js';

const observations: unknown[] = [];
let echoCalls = 0;
@Controller('pm-probe')
class ProbeController {
  @Post()
  echo(@Body() body: { name?: string }) {
    echoCalls += 1;
    return { name: body.name ?? '', fixture: true };
  }
}
describe('PM web-protection documentation probes', () => {
  let app: INestApplication;
  let logger: ReturnType<typeof vi.spyOn>;
  beforeAll(async () => {
    logger = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const module = await Test.createTestingModule({
      controllers: [AuthController, ProbeController],
      providers: [
        AuthRateLimit, JwtAuthGuard,
        { provide: AuthService, useValue: {
          login: vi.fn().mockResolvedValue({ id: 'fixture-user', role: 'CUSTOMER' }),
          signToken: vi.fn().mockReturnValue('NON_SECRET_FIXTURE_TOKEN'),
        } },
        { provide: ConfigService, useValue: { get: (name: string) => name === 'NODE_ENV' ? 'production' : undefined } },
      ],
    }).compile();
    app = module.createNestApplication({ bodyParser: false });
    app.setGlobalPrefix('api');
    configureSecurity(app, true, 'https://allowed.example');
    await app.init();
  });
  afterAll(async () => {
    writeFileSync(process.env.DAYORA_PM_PROTECTION_OUTPUT!, JSON.stringify(observations, null, 2));
    await app?.close();
    logger?.mockRestore();
  });
  it('production login serializes HttpOnly Secure SameSite=Lax and logout clears with matching flags', async () => {
    const login = await request(app.getHttpServer()).post('/api/auth/login')
      .send({ email: 'fixture@example.test', password: 'fixture-password' }).expect(201);
    const cookie = (login.headers['set-cookie'] as unknown as string[]).find(x => x.startsWith('access_token='))!;
    expect(cookie).toBeTruthy();
    expect(cookie).toMatch(/; HttpOnly/i);
    expect(cookie).toMatch(/; Secure/i);
    expect(cookie).toMatch(/; SameSite=Lax/i);
    expect(cookie).toMatch(/; Path=\//i);
    expect(cookie).toMatch(/; Max-Age=604800/i);
    const logout = await request(app.getHttpServer()).post('/api/auth/logout').expect(201);
    const cleared = (logout.headers['set-cookie'] as unknown as string[])[0];
    expect(cleared).toMatch(/access_token=;/);
    expect(cleared).toMatch(/; HttpOnly/i);
    expect(cleared).toMatch(/; Secure/i);
    expect(cleared).toMatch(/; SameSite=Lax/i);
    observations.push({ case: 'production-cookie-options', loginHttp: login.status, logoutHttp: logout.status,
      cookieValue: '[OMITTED_FIXTURE_VALUE]', cookieAttributes: cookie.split(';').slice(1).map(x => x.trim()),
      clearAttributes: cleared.split(';').slice(1).map(x => x.trim()),
      limit: 'HTTP header serialization only; not browser HTTPS cookie acceptance or real user authentication' });
  });
  it('CORS omits allowed-origin for an untrusted simple POST but does not stop fixture handler execution', async () => {
    const before = echoCalls;
    const result = await request(app.getHttpServer()).post('/api/pm-probe')
      .set('Origin', 'https://untrusted.example')
      .type('form').send({ name: 'fixture' }).expect(201);
    expect(result.headers['access-control-allow-origin']).toBeUndefined();
    expect(echoCalls).toBe(before + 1);
    observations.push({ case: 'cors-simple-post-not-a-firewall', http: result.status,
      accessControlAllowOrigin: null, fixtureHandlerExecuted: true,
      limit: 'Stateless unauthenticated fixture endpoint; no browser, customer data, database or CSRF exploit' });
  });
  it('malformed JSON is translated to HTTP 400 without exposing a stack', async () => {
    const result = await request(app.getHttpServer()).post('/api/pm-probe')
      .set('Content-Type', 'application/json').send('{"name":').expect(400);
    expect(result.body.statusCode).toBe(400);
    expect(result.body).not.toHaveProperty('stack');
    observations.push({ case: 'malformed-json-http-error', desiredHttp: 400, actualHttp: result.status,
      response: result.body, interpretation: 'Nest converts the parser error to an HTTP 400 before the filter preserves its public response' });
  });
});
