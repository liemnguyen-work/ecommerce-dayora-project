/** Phân biệt số người sai kiểu với số nằm ngoài khoảng cho phép và kiểm tra cả hai giá trị biên. */

import 'reflect-metadata';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KitModule } from './kit.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AI-17 và AI-18: lỗi số người', () => {
  let app: INestApplication;
  let fetchMock: ReturnType<typeof vi.fn>;
  const output = { scenario: 'PICNIC', people: 4, budget: 500000, owned: [], note: '' };
  /** Thay riêng trường số người trong phản hồi mẫu để xác định đúng nguyên nhân báo lỗi. */
  const gemini = (people: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...output, people }) }] } }] }), { status: 200 });
  beforeEach(async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-key');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [KitModule] }).overrideProvider(PrismaService).useValue({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: [{ scenario: 'PICNIC', useType: 'drink' }] }) } }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it.each([0, 9, 12])('trả mã riêng khi số người %s ngoài khoảng', async (people) => {
    fetchMock.mockResolvedValueOnce(gemini(people));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Mô tả chuyến đi' }).expect(422);
    expect(response.body).toMatchObject({ statusCode: 422, code: 'AI_PEOPLE_OUT_OF_RANGE', message: 'Số người phải từ 1 đến 8.' });
  });

  it('không gọi lỗi ngoài khoảng cho dữ liệu sai kiểu', async () => {
    fetchMock.mockResolvedValueOnce(gemini('12'));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Mô tả chuyến đi' }).expect(422);
    expect(response.body.code).not.toBe('AI_PEOPLE_OUT_OF_RANGE');
  });

  it.each([1, 8])('vẫn chấp nhận biên hợp lệ %s', async (people) => {
    fetchMock.mockResolvedValueOnce(gemini(people));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Mô tả chuyến đi' }).expect(201);
    expect(response.body.people).toBe(people);
  });
});
