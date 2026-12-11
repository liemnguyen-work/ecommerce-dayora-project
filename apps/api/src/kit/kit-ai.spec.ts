import 'reflect-metadata';
import { Logger, ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KitModule } from './kit.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

const validText = 'Nhom 4 nguoi di picnic ngan sach 800k';
const rules = [{ scenario: 'PICNIC', useType: 'drink', essential: true, mode: 'per_person', perPerson: 1 }];
const result = { scenario: 'PICNIC', people: 4, budget: 800000, owned: [{ useType: 'drink', quantity: 2 }], note: 'Picnic' };
const gemini = (data: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }), { status: 200, headers: { 'content-type': 'application/json' } });

describe('POST /api/kits/ai-parse acceptance', () => {
  let app: INestApplication;
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-key-for-tests');
    vi.stubEnv('GEMINI_MODEL', 'test-model');
    vi.stubEnv('DISABLE_RATE_LIMIT', '0');
    fetchMock = vi.fn().mockImplementation(async () => gemini(result));
    vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [KitModule] })
      .overrideProvider(PrismaService).useValue({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ version: 1, rules }) } }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('kiểm tra text', async () => {
    for (const text of ['', '  ', 'ab', 'x'.repeat(301)]) await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text }).expect(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('gửi schema, key và văn bản, trả kết quả 800k', async () => {
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(201);
    expect(response.body).toMatchObject({ scenario: 'PICNIC', people: 4, budget: 800000 });
    expect(fetchMock).toHaveBeenCalledOnce();
    const options = fetchMock.mock.calls[0][1] as RequestInit;
    expect(new Headers(options.headers).get('x-goog-api-key')).toBe('fake-key-for-tests');
    const body = JSON.parse(String(options.body));
    expect(body.generationConfig).toMatchObject({ responseMimeType: 'application/json', responseSchema: expect.any(Object) });
    expect(JSON.stringify(body)).toContain(validText);
  });
  it('lọc useType lạ và cắt note', async () => {
    fetchMock.mockImplementation(async () => gemini({ ...result, owned: [...result.owned, { useType: 'speaker', quantity: 1 }], note: '<script>alert(1)</script>' + 'x'.repeat(220) }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(201);
    expect(response.body.owned).toEqual([expect.objectContaining({ useType: 'drink', quantity: 2 })]);
    expect(response.body.note).not.toContain('<');
    expect(response.body.note.length).toBeLessThanOrEqual(200);
  });
  it('trả 503 khi thiếu key hoặc fetch lỗi, timeout, 429', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(503);
    vi.stubEnv('GEMINI_API_KEY', 'fake-key-for-tests');
    fetchMock.mockRejectedValueOnce(new Error('network')).mockRejectedValueOnce(Object.assign(new Error('timeout'), { name: 'TimeoutError' })).mockResolvedValueOnce(new Response('', { status: 429 }));
    for (let i = 0; i < 3; i++) await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(503);
  });
  it('ghi thời gian, lỗi Gemini và lỗi kết nối theo Rndr-Id mà không ghi khóa hoặc payload', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const requestId = '4b73c52e-3091-469c';
    const brokenBody = new Response();
    vi.spyOn(brokenBody, 'text').mockRejectedValueOnce(new TypeError(validText, { cause: { code: 'UND_ERR_SOCKET' } }));
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({
        error: {
          code: 429,
          status: 'RESOURCE_EXHAUSTED',
          message: 'fake-key-for-tests',
          details: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'RATE_LIMIT_EXCEEDED' }],
        },
      }), { status: 429 }))
      .mockRejectedValueOnce(new TypeError(validText, { cause: { code: 'ENOTFOUND' } }))
      .mockResolvedValueOnce(brokenBody);
    try {
      for (let testAttempt = 0; testAttempt < 3; testAttempt += 1) {
        await request(app.getHttpServer()).post('/api/kits/ai-parse')
          .set('Rndr-Id', requestId).send({ text: validText }).expect(503);
      }
      const entries = warn.mock.calls.map(([message]) => String(message));
      expect(entries.join('\n')).not.toContain(validText);
      expect(entries.join('\n')).not.toContain('fake-key-for-tests');
      expect(entries.map((entry) => JSON.parse(entry))).toEqual([
        expect.objectContaining({ requestId, stage: 'response', headerWaitMs: expect.any(Number), bodyReadMs: expect.any(Number), upstreamHttpStatus: 429, googleErrorCode: 429, googleErrorStatus: 'RESOURCE_EXHAUSTED', googleErrorReason: 'RATE_LIMIT_EXCEEDED' }),
        expect.objectContaining({ requestId, stage: 'headers', headerWaitMs: expect.any(Number), errorName: 'TypeError', causeCode: 'ENOTFOUND' }),
        expect.objectContaining({ requestId, stage: 'body', headerWaitMs: expect.any(Number), bodyReadMs: expect.any(Number), upstreamHttpStatus: 200, errorName: 'TypeError', causeCode: 'UND_ERR_SOCKET' }),
      ]);
    } finally {
      warn.mockRestore();
    }
  });
  it('giới hạn 10 lượt theo IP', async () => {
    for (let i = 0; i < 10; i++) await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(201);
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(429);
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
  it('rejects AI output with people outside 1 to 8', async () => {
    fetchMock.mockImplementation(async () => gemini({ ...result, people: 12 }));
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(422);
  });
  it('trả 502 khi Gemini trả JSON hỏng', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{' }] } }] }), { status: 200, headers: { 'content-type': 'application/json' } }));
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: validText }).expect(502);
  });
  it('chuẩn hóa owned tự lo từ AI trong parse', async () => {
    fetchMock.mockImplementation(async () =>
      gemini({
        ...result,
        people: 4,
        owned: [
          {
            useType: 'drink',
            quantity: 1,
            selfProvided: true,
          },
        ],
      }),
    );

    const response = await request(app.getHttpServer())
      .post('/api/kits/ai-parse')
      .send({ text: 'Nhóm 4 người tự mang bình nước' })
      .expect(201);

    expect(response.body.owned).toEqual([
      expect.objectContaining({
        useType: 'drink',
        quantity: 4,
      }),
    ]);
  });
  it('chuẩn hóa đồ dùng chung tự lo theo sức chứa', async () => {
    const prisma = app.get(PrismaService);
    vi.mocked(prisma.ruleSet.findFirst).mockResolvedValueOnce({
      version: 1,
      rules: [{ scenario: 'PICNIC', useType: 'seating', essential: true, mode: 'shared', perPerson: 1 }],
    } as never);
    fetchMock.mockImplementation(async () => gemini({
      ...result,
      people: 4,
      owned: [{ useType: 'seating', quantity: 2, capacityPeople: 1, selfProvided: true }],
    }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse')
      .send({ text: 'Nhóm 4 người tự mang thảm' }).expect(201);
    expect(response.body.owned).toEqual([
      expect.objectContaining({ useType: 'seating', quantity: 1, capacityPeople: 4 }),
    ]);
  });
  // Proposed chat contract: { text, needs, lines } -> { needs, changes, note }.
  it('mua lại bình nước đã tự lo', async () => {
    fetchMock.mockResolvedValueOnce(gemini({ changes: [{ ruleId: 'PICNIC:drink', selected: true }], note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-chat').send({
      text: 'Mua lại bình nước, không tự mang nữa',
      needs: { scenario: 'PICNIC', people: 4, budget: 800000, owned: [{ useType: 'drink', quantity: 4, selfProvided: true }] },
      lines: [{ ruleId: 'PICNIC:drink', useType: 'drink', selected: false }],
    }).expect(201);
    expect(response.body.needs.owned).not.toEqual(expect.arrayContaining([expect.objectContaining({ useType: 'drink' })]));
    expect(response.body.changes).toEqual(expect.arrayContaining([expect.objectContaining({ ruleId: 'PICNIC:drink', selected: true })]));
    expect(response.body.note).toContain('bộ sẽ mua');
  });

  it('chuẩn hóa owned tự lo từ AI trong parse và chat', async () => {
    const needs = { scenario: 'PICNIC', people: 4, budget: 800000, owned: [{ useType: 'drink', quantity: 1, selfProvided: true }], note: '' };
    fetchMock.mockResolvedValueOnce(gemini(needs)).mockResolvedValueOnce(gemini({ needs, changes: [], note: '' }));
    const parsed = await request(app.getHttpServer()).post('/api/kits/ai-parse')
      .send({ text: 'Nhóm 4 người tự mang bình nước' }).expect(201);
    const chat = await request(app.getHttpServer()).post('/api/kits/ai-chat')
      .send({ text: 'Tự mang bình nước', needs, lines: [] }).expect(201);
    const expected = expect.arrayContaining([expect.objectContaining({ useType: 'drink', quantity: 4 })]);
    expect(parsed.body.owned).toEqual(expected);
    expect(chat.body.needs.owned).toEqual(expected);
  });
  it('chat giữ đồ tự lo khi không chọn mua lại', async () => {
    fetchMock.mockResolvedValueOnce(gemini({ changes: [{ ruleId: 'PICNIC:drink', selected: false }], note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-chat').send({
      text: 'Không mua thêm bình nước',
      needs: { scenario: 'PICNIC', people: 4, budget: 800000, owned: [{ useType: 'drink', quantity: 4, selfProvided: true }] },
      lines: [{ ruleId: 'PICNIC:drink', useType: 'drink', selected: false }],
    }).expect(201);
    expect(response.body.needs.owned).toEqual([expect.objectContaining({ useType: 'drink', quantity: 4 })]);
  });

  it('chat từ chối thay đổi rule không có trong bộ', async () => {
    fetchMock.mockResolvedValueOnce(gemini({ changes: [{ ruleId: 'PICNIC:unknown', selected: true }], note: '' }));
    await request(app.getHttpServer()).post('/api/kits/ai-chat').send({
      text: 'Thêm món này vào bộ',
      needs: { scenario: 'PICNIC', people: 4, budget: 800000, owned: [] },
      lines: [{ ruleId: 'PICNIC:drink', useType: 'drink', selected: false }],
    }).expect(422);
  });
  it('chat chuẩn hóa sức chứa tự lo nhưng giữ lượng đồ đã có', async () => {
    const prisma = app.get(PrismaService);
    vi.mocked(prisma.ruleSet.findFirst).mockResolvedValueOnce({ version: 1, rules: [
      { scenario: 'PICNIC', useType: 'seating', mode: 'shared', perPerson: 1 },
      { scenario: 'PICNIC', useType: 'drink', mode: 'per_person', perPerson: 1 },
    ] } as never);
    fetchMock.mockResolvedValueOnce(gemini({ changes: [], note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-chat').send({
      text: 'Tự mang thảm và đã có hai bình nước',
      needs: { scenario: 'PICNIC', people: 4, budget: 800000, owned: [
        { useType: 'seating', quantity: 2, capacityPeople: 1, selfProvided: true },
        { useType: 'drink', quantity: 2 },
      ] },
      lines: [],
    }).expect(201);
    expect(response.body.needs.owned).toEqual([
      expect.objectContaining({ useType: 'seating', quantity: 1, capacityPeople: 4 }),
      expect.objectContaining({ useType: 'drink', quantity: 2 }),
    ]);
  });

  it('từ chối chuẩn hóa tự lo khi không có định mức trong kịch bản', async () => {
    fetchMock.mockResolvedValueOnce(gemini({ ...result, scenario: 'BEACH', owned: [{ useType: 'drink', selfProvided: true }] }));
    await request(app.getHttpServer()).post('/api/kits/ai-parse')
      .send({ text: 'Đi biển bốn người tự mang nước' }).expect(422);
  });
});
