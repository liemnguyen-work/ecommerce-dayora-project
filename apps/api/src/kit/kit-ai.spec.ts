import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

const testGeminiKey = 'dayora-qa-fake-gemini-key';
const picnicText = 'Nhóm 4 người đi picnic ngân sách 800k';
const picnicTrip = {
  scenario: 'PICNIC',
  people: 4,
  budget: 800000,
  owned: [],
  note: '',
};

function geminiReply(text: string) {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
}

describe('Kit AI', () => {
  let app: INestApplication | undefined;
  const geminiFetch = vi.fn<typeof fetch>();

  function parse(text: string) {
    if (!app) throw new Error('Test app has not started');
    return request(app.getHttpServer())
      .post('/api/kits/ai-parse')
      .send({ text });
  }

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', 'dayora-qa-jwt-secret-only-for-tests');
    vi.stubEnv('GEMINI_API_KEY', testGeminiKey);
    vi.stubEnv('DISABLE_RATE_LIMIT', '0');

    geminiFetch
      .mockReset()
      .mockRejectedValue(new Error('Unexpected call to Gemini'));
    vi.stubGlobal('fetch', geminiFetch);

    const module = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        ruleSet: {
          findFirst: vi.fn().mockResolvedValue({
            id: 'qa-ruleset',
            version: 1,
            status: 'PUBLISHED',
            rules: [
              {
                scenario: 'PICNIC',
                useType: 'drink',
                essential: true,
                mode: 'per_person',
                perPerson: 1,
              },
            ],
          }),
        },
      })
      .compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    try {
      await app?.close();
    } finally {
      app = undefined;
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  it('kiểm tra text', async () => {
    for (const text of ['', 'ab', 'x'.repeat(301)]) {
      const response = await parse(text);
      expect(response.status, 'Độ dài text: ' + text.length).toBe(400);
    }

    expect(geminiFetch).not.toHaveBeenCalled();
  });

  it('gửi schema, key và văn bản, trả kết quả 800k', async () => {
    geminiFetch.mockResolvedValueOnce(geminiReply(JSON.stringify(picnicTrip)));

    const response = await parse(picnicText);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(picnicTrip);
    expect(geminiFetch).toHaveBeenCalledTimes(1);

    const options = geminiFetch.mock.calls[0]?.[1];
    expect(new Headers(options?.headers).get('x-goog-api-key')).toBe(
      testGeminiKey,
    );

    const payload = JSON.parse(String(options?.body));
    expect(payload.contents).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'user',
          parts: expect.arrayContaining([
            expect.objectContaining({ text: picnicText }),
          ]),
        }),
      ]),
    );
    expect(payload.generationConfig).toMatchObject({
      responseMimeType: 'application/json',
      responseSchema: {
        properties: {
          scenario: { enum: ['PICNIC', 'DATE', 'BEACH'] },
          people: { type: 'INTEGER' },
          budget: { type: 'INTEGER', nullable: true },
          owned: { type: 'ARRAY' },
          note: { type: 'STRING' },
        },
      },
    });
  });

  it('lọc useType lạ và cắt note', async () => {
    const prefix = 'Mang thêm nước ';
    const padding = 'a'.repeat(220);
    geminiFetch.mockResolvedValueOnce(
      geminiReply(
        JSON.stringify({
          ...picnicTrip,
          owned: [
            { useType: 'drink', quantity: 2 },
            { useType: 'speaker', quantity: 1 },
          ],
          note: '<b>Mang thêm</b>\tnước ' + padding,
        }),
      ),
    );

    const response = await parse('Đi picnic 4 người, đã có 2 bình nước và 1 loa');

    expect(response.status).toBe(201);
    expect(response.body.owned).toEqual([
      expect.objectContaining({ useType: 'drink', quantity: 2 }),
    ]);
    expect(response.body.note).toBe(
      prefix + padding.slice(0, 200 - prefix.length),
    );
  });

  it('trả 503 khi thiếu key hoặc fetch lỗi, timeout, 429', async () => {
    vi.stubEnv('GEMINI_API_KEY', undefined);
    const missingKey = await parse(picnicText);
    expect(missingKey.status, 'Thiếu Gemini API key').toBe(503);
    expect(missingKey.body.message).toBe('Tính năng AI chưa được cấu hình');
    expect(geminiFetch).not.toHaveBeenCalled();

    vi.stubEnv('GEMINI_API_KEY', testGeminiKey);

    geminiFetch.mockRejectedValueOnce(new TypeError('Network error'));
    const networkError = await parse(picnicText);
    expect(networkError.status, 'Lỗi mạng').toBe(503);

    geminiFetch.mockRejectedValueOnce(
      new DOMException('Gemini request timed out', 'TimeoutError'),
    );
    const timeout = await parse(picnicText);
    expect(timeout.status, 'Timeout').toBe(503);
    expect(timeout.body.message).toContain('AI đang bận');

    geminiFetch.mockResolvedValueOnce(new Response(null, { status: 429 }));
    const quotaError = await parse(picnicText);
    expect(quotaError.status, 'Gemini trả 429').toBe(503);
    expect(geminiFetch).toHaveBeenCalledTimes(3);
  });

  it('giới hạn 10 lượt theo IP', async () => {
    geminiFetch.mockImplementation(async () =>
      geminiReply(JSON.stringify(picnicTrip)),
    );

    for (let attempt = 1; attempt <= 10; attempt++) {
      const response = await parse(picnicText);
      expect(response.status, 'Lượt ' + attempt).toBe(201);
    }

    const blocked = await parse(picnicText);
    expect(blocked.status, 'Lượt 11').toBe(429);

    const retryAfter = Number(blocked.headers['retry-after']);
    expect(Number.isInteger(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(600);
    expect(geminiFetch).toHaveBeenCalledTimes(10);
  });

  it('trả 502 khi Gemini trả JSON hỏng', async () => {
    geminiFetch.mockResolvedValueOnce(geminiReply('{'));

    const response = await parse(picnicText);

    expect(response.status).toBe(502);
  });

  it('trả 422 khi số người nằm ngoài khoảng 1–8', async () => {
    for (const people of [0, 9]) {
      geminiFetch.mockResolvedValueOnce(
        geminiReply(JSON.stringify({ ...picnicTrip, people })),
      );

      const response = await parse(picnicText);

      expect(response.status, 'Số người: ' + people).toBe(422);
    }
  });
});