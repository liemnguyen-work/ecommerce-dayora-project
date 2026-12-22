/** Theo dõi số người và đồ đã mang từ lời nhắn qua API phân tích đến số lượng cần mua khi tạo bộ. */

import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { KitModule } from './kit.module.js';

const rules = [
  { scenario: 'PICNIC', useType: 'seating', mode: 'shared', perPerson: 1, essential: true },
  { scenario: 'PICNIC', useType: 'drink_personal', mode: 'per_person', perPerson: 1, essential: true },
  { scenario: 'BEACH', useType: 'tissue', mode: 'per_person', perPerson: 10, essential: true },
];
const skus = rules.map(({ useType, scenario }) => ({
  id: useType, code: useType, useType, capacityPeople: useType === 'seating' ? 4 : null,
  unitQty: useType === 'tissue' ? 20 : 1, price: 10000, salePrice: null, stock: 20, reserved: 1,
  status: 'ACTIVE', product: { name: useType, status: 'ACTIVE', scenarios: [scenario] },
}));

describe('Kit AI — từ mô tả của khách đến POST /kits/build', () => {
  let app: INestApplication;
  const fetchMock = vi.fn();
  beforeEach(async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', fetchMock);
    const module = await Test.createTestingModule({ imports: [KitModule] })
      .overrideProvider(PrismaService).useValue({
        // Cố định phiên bản quy tắc để đối chiếu cách tính số lượng qua hai bước.
        ruleSet: { findFirst: async () => ({ version: 3, rules }) },
        // Chỉ trả các biến thể có trong dữ liệu thử, gồm cả quy cách đóng gói.
        sku: { findMany: async () => skus },
        // Giữ phí giao 30.000 đồng và không áp dụng ngưỡng miễn phí trong ca này.
        shippingRate: { findUnique: async () => ({ fee: 30000, freeFromValue: null }) },
      }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterEach(async () => { await app.close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); fetchMock.mockReset(); });

  /** Giả lập một phản hồi của Gemini rồi gửi lời nhắn gốc đến API phân tích. */
  function parse(text: string, modelOutput: object) {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(modelOutput) }] } }] }));
    return request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text }).expect(201);
  }
  /** Gửi nhu cầu sau phân tích đến API tạo bộ để kiểm tra phần còn thiếu và số gói cần mua. */
  function build(scenario: string, people: number | null, budget: number, owned: { useType: string; quantity?: number; capacityPeople?: number }[]) {
    return request(app.getHttpServer()).post('/api/kits/build').send({
      scenario, people, budget, owned: owned.map(({ useType, quantity, capacityPeople }) => ({ useType, quantity, capacityPeople })),
    });
  }

  it.each([
    { id: 'AI-03', text: 'Nhóm 4 người đi picnic, ngân sách 800k, đã mang sẵn 1 thảm picnic 4 chỗ và 1 bình nước.', bottles: 1, hasMat: true, budget: 800000 },
    { id: 'AI-15', text: 'Bốn người đi picnic, đã có 2 bình nước, chưa chốt ngân sách.', bottles: 2, hasMat: false, budget: null },
  ])('$id giữ số bình ngay cả khi Gemini trả số bình bằng số người', async ({ text, bottles, budget, hasMat }) => {
    const mat = { useType: 'seating', quantity: 1, capacityPeople: 4 };
    const { body } = await parse(text, {
      scenario: 'PICNIC', people: 4, budget, note: '',
      owned: [...(hasMat ? [mat] : []), { useType: 'drink_personal', quantity: 4, quantitySpecified: false, selfProvided: true }],
    });
    expect(body).toMatchObject({ scenario: 'PICNIC', people: 4, budget });
    expect(body.owned).toEqual([...(hasMat ? [mat] : []), { useType: 'drink_personal', quantity: bottles, selfProvided: true }]);
    const kit = await build(body.scenario, body.people, body.budget ?? 800000, body.owned).expect(201);
    expect(kit.body.lines).toContainEqual(expect.objectContaining({ useType: 'drink_personal', owned: bottles, toBuy: 4 - bottles, quantity: 4 - bottles }));
    if (hasMat) expect(kit.body.lines).toContainEqual(expect.objectContaining({ useType: 'seating', owned: 4, toBuy: 0 }));
  });

  it.each([
    { id: 'AI-13', text: 'Cả nhóm 6 người đi biển, ngân sách 1tr2, đã chuẩn bị 10 tờ khăn giấy.', modelPeople: 6, people: 6, confirmed: 6, budget: 1200000, required: 60, toBuy: 50, packs: 3 },
    { id: 'AI-16', text: 'Cuối tuần đi biển, có 800k và 10 tờ khăn giấy. Số người chưa chốt.', modelPeople: 1, people: null, confirmed: 4, budget: 800000, required: 40, toBuy: 30, packs: 2 },
  ])('$id giữ số tờ, chỉ build khi có số người hợp lệ và làm tròn theo quy cách', async ({ text, modelPeople, people, confirmed, budget, required, toBuy, packs }) => {
    const { body } = await parse(text, {
      scenario: 'BEACH', people: modelPeople, budget, note: '',
      owned: [{ useType: 'tissue', quantity: 60, quantitySpecified: true, selfProvided: true }],
    });
    expect(body).toMatchObject({ scenario: 'BEACH', people, budget, owned: [{ useType: 'tissue', quantity: 10 }] });
    if (people === null) await build(body.scenario, null, body.budget, body.owned).expect(400);
    const kit = await build(body.scenario, confirmed, body.budget, body.owned).expect(201);
    expect(kit.body.lines).toContainEqual(expect.objectContaining({
      useType: 'tissue', required, owned: 10, toBuy, quantity: packs, sku: expect.objectContaining({ unitQty: 20 }),
    }));
  });

  it.each([
    'Đi biển, chưa có 10 tờ khăn giấy. Mình tự lo khăn giấy.',
    'Đi biển, cần mua 10 tờ khăn giấy. Mình tự lo khăn giấy.',
    'Đi biển, đã mang 1 gói khăn giấy. Mình tự lo khăn giấy.',
  ])('không dùng số muốn mua, số bị phủ định hoặc số gói làm số tờ: %s', async (text) => {
    const { body } = await parse(text, {
      scenario: 'BEACH', people: 4, budget: null, note: '',
      owned: [{ useType: 'tissue', selfProvided: true, quantitySpecified: false }],
    });
    expect(body.owned).toEqual([{ useType: 'tissue', selfProvided: true, quantity: 40 }]);
  });

  it('dùng số người đã chốt sau cùng và giữ kết quả cộng khi một món được khai hai lần', async () => {
    const { body } = await parse('Số người chưa chốt. Mình có một bình nước, cả nhóm có hai bình nước nữa. Chốt lại 4 người.', {
      scenario: 'PICNIC', people: 4, budget: null, note: '',
      owned: [{ useType: 'drink_personal', quantity: 3, quantitySpecified: true }],
    });
    expect(body.people).toBe(4);
    expect(body.owned).toEqual([{ useType: 'drink_personal', quantity: 3 }]);
  });
});
