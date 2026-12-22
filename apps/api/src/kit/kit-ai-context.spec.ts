/** Kiểm tra các lượt hỏi tiếp chỉ thay đổi thông tin khách yêu cầu và giữ phần còn lại của chuyến đi. */

import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mergeTripPatch } from './kit-ai-context.js';
import { KitModule } from './kit.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { KitAiContextDto } from './kit.dto.js';

const types = ['seating', 'drink_personal', 'tissue'];
/** Tạo chuyến đi biển với ngân sách, chỗ ngồi và bình nước có sẵn để đối chiếu sau chỉnh sửa. */
const context = (): KitAiContextDto => ({ scenario: 'BEACH', people: 4, budget: 800000, owned: [{ useType: 'seating', quantity: 1, capacityPeople: 4 }, { useType: 'drink_personal', quantity: 2 }] });
const empty = { scenario: null, people: null, budget: null, owned: [] };
/** Tạo phản hồi JSON của Gemini cho từng trường hợp bổ sung thông tin. */
const gemini = (data: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }), { status: 200, headers: { 'content-type': 'application/json' } });

describe('trip patches preserve customer requirements', () => {
  it('changes people only and preserves budget, trip and owned quantities', () => {
    const before = context(); const snapshot = JSON.stringify(before);
    expect(mergeTripPatch({ people: 6, note: '' }, before, types)).toEqual({ ...before, people: 6, note: '' });
    expect(JSON.stringify(before)).toBe(snapshot);
  });
  it('keeps an unknown party size and does not invent mat capacity', () => {
    expect(mergeTripPatch({ scenario: 'PICNIC', ownedUpdates: [{ useType: 'seating' }], note: '' }, empty, types)).toEqual({ ...empty, scenario: 'PICNIC', owned: [{ useType: 'seating' }], note: '' });
  });
  it('updates one owned type and preserves the rest', () => {
    expect(mergeTripPatch({ ownedUpdates: [{ useType: 'drink_personal', quantity: 3 }], note: '' }, context(), types).owned).toEqual([{ useType: 'seating', quantity: 1, capacityPeople: 4 }, { useType: 'drink_personal', quantity: 3 }]);
  });
  it('preserves mat count while supplying missing capacity', () => {
    const current = { ...empty, owned: [{ useType: 'seating', quantity: 2 }] };
    expect(mergeTripPatch({ ownedUpdates: [{ useType: 'seating', capacityPeople: 4 }], note: '' }, current, types).owned).toEqual([{ useType: 'seating', quantity: 2, capacityPeople: 4 }]);
  });
  it('allows explicitly clearing optional budget and owned declarations', () => {
    expect(mergeTripPatch({ budget: null, people: null, clearOwned: true, note: '' }, context(), types)).toMatchObject({ budget: null, people: null, owned: [] });
  });
  it.each([{ remove: true }, { quantity: 0 }])('removes only the requested item %j', change => {
    expect(mergeTripPatch({ ownedUpdates: [{ useType: 'drink_personal', ...change }], note: '' }, context(), types).owned).toEqual([{ useType: 'seating', quantity: 1, capacityPeople: 4 }]);
  });
  it('can mark an existing quantity explicitly unknown', () => {
    expect(mergeTripPatch({ ownedUpdates: [{ useType: 'drink_personal', quantity: null }], note: '' }, context(), types).owned[1]).toEqual({ useType: 'drink_personal' });
  });
  it.each([0, 9, -2, 100])('rejects people %s with the existing error code', people => {
    expect(() => mergeTripPatch({ people, note: '' }, context(), types)).toThrow(expect.objectContaining({ response: expect.objectContaining({ code: 'AI_PEOPLE_OUT_OF_RANGE' }) }));
  });
  it.each([
    null, [], { note: '', total: 0 }, { note: '', scenario: 'CAMP' }, { note: '', people: 2.5 }, { note: '', scenario: ['PICNIC'] },
    { note: '', budget: 0 }, { note: '', budget: -1 }, { note: '', budget: Number.MAX_SAFE_INTEGER + 1 },
    { note: '', clearOwned: 'true' }, { note: '', ownedUpdates: {} },
    { note: '', ownedUpdates: [{ useType: 'seating', capacityPeople: 0 }] },
    { note: '', ownedUpdates: [{ useType: 'seating', quantity: 21 }] },
    { note: '', ownedUpdates: [{ useType: 'speaker', quantity: 1 }] },
    { note: '', ownedUpdates: [{ useType: 'drink_personal', capacityPeople: 4 }] },
    { note: '', ownedUpdates: [{ useType: 'seating', price: 0 }] },
    { note: '', ownedUpdates: [{ useType: 'seating' }, { useType: 'seating' }] },
  ])('rejects malformed/model-invented fields %j', patch => expect(() => mergeTripPatch(patch, context(), types)).toThrow());
  it('sanitizes the model note', () => expect(mergeTripPatch({ note: '<b>OK</b>' + 'x'.repeat(250) }, context(), types).note).toHaveLength(200));
});

describe('ai-parse HTTP context extension (mock Gemini, no external DB)', () => {
  let app: INestApplication;
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only-key'); vi.stubEnv('GEMINI_MODEL', 'test-model');
    fetchMock = vi.fn().mockImplementation(async () => gemini({ people: 6, note: '' })); vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [KitModule] }).overrideProvider(PrismaService)
      .useValue({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: types.map(useType => ({ scenario: 'BEACH', useType, mode: 'personal', perPerson: 1 })) }) } }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })); await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it('accepts contextual requests, supplies model context and returns a merged snapshot', async () => {
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đổi thành 6 người, giữ nguyên ngân sách', context: context() }).expect(201);
    expect(response.body).toEqual({ ...context(), people: 6, note: '' });
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(JSON.parse(body.contents[0].parts[0].text).current.budget).toBe(800000);
    expect(body.systemInstruction.parts[0].text).toContain('Omit every unchanged field');
  });
  it('starts a new unknown trip without guessing people', async () => {
    fetchMock.mockImplementation(async () => gemini({ scenario: 'PICNIC', budget: 500000, note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Picnic 500k, chưa chốt số người', context: empty }).expect(201);
    expect(response.body).toMatchObject({ scenario: 'PICNIC', budget: 500000, people: null });
  });
  it.each([
    { ...context(), people: 9 }, { ...context(), budget: -1 }, { ...context(), scenario: 'INVALID' },
    { ...context(), owned: [{ useType: 'seating', quantity: -1 }] }, { ...context(), total: 0 },
    { ...context(), owned: [{ useType: 'seating', stock: 10 }] },
    { ...context(), owned: [{ useType: 'drink_personal', quantity: 21 }] },
    { ...context(), owned: [{ useType: 'drink_personal', capacityPeople: 4 }] },
  ])('rejects invalid client context before calling Gemini %j', current => request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Chỉnh bộ đồ', context: current }).expect(400).then(() => expect(fetchMock).not.toHaveBeenCalled()));
  it('keeps explicit unknown people even when the model guesses a count', async () => {
    fetchMock.mockImplementation(async () => gemini({ scenario: 'PICNIC', people: 4, note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đi picnic. Chưa chốt số người.', context: context() }).expect(201);
    expect(response.body.people).toBeNull(); expect(response.body.budget).toBe(800000);
  });
  it('preserves the literal owned-sheet correction in contextual mode', async () => {
    fetchMock.mockImplementation(async () => gemini({ ownedUpdates: [{ useType: 'tissue', quantity: 100 }], note: '' }));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Đã có 10 tờ khăn giấy.', context: context() }).expect(201);
    expect(response.body.owned).toContainEqual({ useType: 'tissue', quantity: 10 });
    expect(response.body.owned).toContainEqual({ useType: 'drink_personal', quantity: 2 });
  });
  it('retains legacy text-only response contract', async () => {
    const legacy = { scenario: 'BEACH', people: 4, budget: 800000, owned: [], note: '' };
    fetchMock.mockImplementation(async () => gemini(legacy));
    const response = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: '4 người đi biển 800k' }).expect(201);
    expect(response.body).toEqual(legacy);
  });
  it('returns existing 503 behavior when the model is unavailable', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 429 }));
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'Chỉnh bộ đồ', context: context() }).expect(503);
  });
});
