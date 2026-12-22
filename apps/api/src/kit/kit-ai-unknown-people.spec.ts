/** Kiểm tra việc giữ thông tin đã biết khi chưa chốt số người và ngăn suy đoán số đồ khách tự mang. */

import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KitModule } from './kit.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AI-16: chưa xác định số người', () => {
  let app: INestApplication;
  let fetchMock: ReturnType<typeof vi.fn>;
  const rule = { id: 'BEACH:tissue', scenario: 'BEACH', useType: 'tissue', mode: 'personal', kind: 'ESSENTIAL', perPerson: 10 };
  const output = { scenario: 'BEACH', people: null, budget: 800000, owned: [{ useType: 'tissue', quantity: 10, selfProvided: true, quantitySpecified: true }], note: 'Số người chưa chốt.' };
  /** Mô phỏng phản hồi Gemini để thử trường hợp thiếu số người, sai kiểu hoặc vượt giới hạn. */
  const gemini = (data: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }), { status: 200 });
  beforeEach(async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    fetchMock = vi.fn().mockResolvedValue(gemini(output));
    vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [KitModule] }).overrideProvider(PrismaService).useValue({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ version: 1, rules: [rule] }) } }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('giữ thông tin đã biết và yêu cầu xác nhận số người trước khi build', async () => {
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đi biển, có 800k và 10 tờ khăn giấy. Số người chưa chốt.' }).expect(201);
    expect(response.body).toMatchObject({ scenario: 'BEACH', people: null, budget: 800000, owned: [{ useType: 'tissue', quantity: 10, selfProvided: true }] });
    const body = JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body));
    expect(body.generationConfig.responseSchema.properties.people.nullable).toBe(true);
    await request(app.getHttpServer()).post('/api/kits/build').send({ scenario: 'BEACH', people: null, budget: 800000, owned: [{ useType: 'tissue', quantity: 10 }] }).expect(400);
  });

  it('không suy số đồ tự lo khi chưa biết số người và số lượng', async () => {
    fetchMock.mockResolvedValueOnce(gemini({ ...output, owned: [{ useType: 'tissue', selfProvided: true, quantitySpecified: false }] }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đi biển và tự mang khăn, chưa rõ bao nhiêu người.' }).expect(201);
    expect(response.body.owned).toEqual([{ useType: 'tissue', selfProvided: true }]);
  });

  it.each([0, 9, '4'])('từ chối số người sai kiểu hoặc ngoài giới hạn: %s', async (people) => {
    fetchMock.mockResolvedValueOnce(gemini({ ...output, people }));
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đi biển với gia đình.' }).expect(422);
  });
});
