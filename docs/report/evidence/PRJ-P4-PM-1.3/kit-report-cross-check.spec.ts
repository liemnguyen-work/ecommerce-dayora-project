import 'reflect-metadata';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { writeFileSync } from 'node:fs';

// Only Prisma is mocked; source controller/DTO/service/engine/shipping are unchanged.
vi.mock('../prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }));
import { PrismaService } from '../prisma/prisma.service';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';
import { KitAiService } from './kit-ai.service';
import { buildKitSnapshot } from './kit-engine';

const fixtureVersion = 1001;
const dbRules = [
  { scenario: 'PICNIC', useType: 'seating', mode: 'shared', perPerson: 1, essential: true, unit: 'chỗ' },
  { scenario: 'PICNIC', useType: 'utensils', mode: 'per_person', perPerson: 1, essential: true, unit: 'suất' },
  { scenario: 'PICNIC', useType: 'drink_cup', mode: 'per_person', perPerson: 1, essential: true, unit: 'ly' },
  { scenario: 'PICNIC', useType: 'tissue', mode: 'per_person', perPerson: 1, essential: true, unit: 'lượt dùng' },
  { scenario: 'PICNIC', useType: 'trash_bag', mode: 'per_person', perPerson: 1, essential: true, unit: 'lượt dùng' },
  { scenario: 'PICNIC', useType: 'cooler_bag', mode: 'shared', perPerson: 1, essential: true, unit: 'người' },
  { scenario: 'PICNIC', useType: 'boardgame', mode: 'shared', perPerson: 1, essential: false, unit: 'người' },
];
function sku(useType: string, code: string, price: number, unitQty = 1, capacityPeople: number | null = null) {
  return {
    id: code, code, useType, price, salePrice: null, unitQty, capacityPeople,
    unit: 'đơn vị bán', stock: 100, reserved: 0, status: 'ACTIVE',
    product: { name: code, status: 'ACTIVE', scenarios: ['PICNIC'] },
  };
}
const dbSkus = [
  sku('seating', 'DEMO-MAT4', 85000, 1, 4),
  sku('utensils', 'DEMO-SET5', 45000, 5),
  sku('drink_cup', 'DEMO-CUP1', 5000),
  sku('tissue', 'DEMO-WIPE5', 20000, 5),
  sku('trash_bag', 'DEMO-TRASH5', 15000, 5),
  sku('cooler_bag', 'DEMO-COOLER5', 100000, 1, 5),
  sku('boardgame', 'DEMO-GAME5', 60500, 1, 5),
];
const shippingRate = { fee: 30000, freeFromValue: null };
const inputFor = (people: number) => ({
  scenario: 'PICNIC', people, budget: 350000,
  owned: [{ useType: 'cooler_bag', quantity: 1, capacityPeople: 5 }],
  lines: [{ ruleId: 'PICNIC:boardgame', skuId: 'DEMO-GAME5', quantity: 1, selected: true }],
});
// Independently calculated literal expectations, not derived from the engine.
const handCases = [
  { people: 1, quantities: [1,1,1,1,1,0,1], amounts: [85000,45000,5000,20000,15000,0,60500], subtotal: 230500, total: 260500, overBy: 0 },
  { people: 4, quantities: [1,1,4,1,1,0,1], amounts: [85000,45000,20000,20000,15000,0,60500], subtotal: 245500, total: 275500, overBy: 0 },
  { people: 5, quantities: [2,1,5,1,1,0,1], amounts: [170000,45000,25000,20000,15000,0,60500], subtotal: 335500, total: 365500, overBy: 15500 },
];
const prisma = {
  ruleSet: { findFirst: vi.fn().mockResolvedValue({ version: fixtureVersion, status: 'PUBLISHED', rules: dbRules }) },
  sku: { findMany: vi.fn().mockResolvedValue(dbSkus) },
  shippingRate: { findUnique: vi.fn().mockResolvedValue(shippingRate) },
};
const evidence = {
  sourceSha: process.env.REPORT_SOURCE_SHA, at: new Date().toISOString(),
  scope: 'Local HTTP controller/DTO/service/engine; Prisma mocked; no Supabase writes or Gemini calls',
  fixture: { label: 'Charter illustration; not shared catalog or RuleSet v1', version: fixtureVersion, rules: dbRules, skus: dbSkus, shippingRate },
  cases: [] as unknown[], controls: [] as unknown[],
};
describe('PRJ-P4-PM-1.3 local hand-to-machine cross-check', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [KitController],
      providers: [KitService, { provide: PrismaService, useValue: prisma },
        { provide: KitAiService, useValue: { parse: vi.fn(), chat: vi.fn() } }],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });
  afterAll(async () => {
    if (process.env.REPORT_OUTPUT) writeFileSync(process.env.REPORT_OUTPUT, JSON.stringify(evidence, null, 2));
    await app?.close();
  });
  for (const hand of handCases) {
    it(hand.people + ' people: every quantity, line and total match the hand table', async () => {
      const input = inputFor(hand.people);
      const response = await request(app.getHttpServer()).post('/api/kits/build').send(input).expect(201);
      const actual = response.body;
      expect(actual.lines.map((l: { quantity: number }) => l.quantity)).toEqual(hand.quantities);
      expect(actual.lines.map((l: { lineTotal: number }) => l.lineTotal)).toEqual(hand.amounts);
      expect(actual).toMatchObject({ ruleSetVersion: fixtureVersion, complete: true, warnings: [],
        subtotal: hand.subtotal, shippingFee: 30000, shippingFeeEstimated: true,
        total: hand.total, overBy: hand.overBy, overBudget: hand.overBy > 0 });
      expect(actual.lines.find((l: { useType: string }) => l.useType === 'cooler_bag'))
        .toMatchObject({ required: hand.people, owned: 5, toBuy: 0, quantity: 0, lineTotal: 0 });
      evidence.cases.push({ input, httpStatus: response.status, hand, actual, difference: {
        quantities: actual.lines.map((l: { quantity: number }, i: number) => l.quantity - hand.quantities[i]),
        amounts: actual.lines.map((l: { lineTotal: number }, i: number) => l.lineTotal - hand.amounts[i]),
        subtotal: actual.subtotal - hand.subtotal, total: actual.total - hand.total,
        shippingFee: actual.shippingFee - 30000, overBy: actual.overBy - hand.overBy } });
    });
  }
  it('335500 is the charter subtotal, not a shipping-inclusive total', () => {
    const rules = dbRules.map(r => ({ ...r, id: r.scenario + ':' + r.useType,
      mode: r.mode === 'shared' ? 'shared' : 'personal', kind: r.essential ? 'ESSENTIAL' : 'OPTIONAL' }));
    const skus = dbSkus.map(({ product, ...s }) => ({ ...s, scenarios: product.scenarios }));
    const actual = buildKitSnapshot(inputFor(5), rules, skus, shippingRate);
    expect(actual).toMatchObject({ subtotal: 335500, shippingFee: 30000, total: 365500, overBudget: true, overBy: 15500 });
    evidence.controls.push({ name: 'Shipping included in budget', actual });
  });
  it('the raw charter request cannot infer owned capacity or select the optional game', async () => {
    const input = { scenario: 'PICNIC', people: 5, budget: 350000, owned: [{ useType: 'cooler_bag', quantity: 1 }] };
    const response = await request(app.getHttpServer()).post('/api/kits/build').send(input).expect(201);
    const actual = response.body;
    expect(actual.lines.find((l: { useType: string }) => l.useType === 'cooler_bag'))
      .toMatchObject({ owned: 0, toBuy: 5, quantity: 1, lineTotal: 100000 });
    expect(actual.lines.find((l: { useType: string }) => l.useType === 'boardgame'))
      .toMatchObject({ selected: false, quantity: 0, lineTotal: 0 });
    expect(actual).toMatchObject({ subtotal: 375000, shippingFee: 30000, total: 405000, overBy: 55000 });
    evidence.controls.push({ name: 'Exact raw charter payload', input, httpStatus: response.status, actual });
  });
  it('the optional item stays unselected without explicit customer selection', async () => {
    const { lines: ignored, ...input } = inputFor(5); void ignored;
    const response = await request(app.getHttpServer()).post('/api/kits/build').send(input).expect(201);
    const actual = response.body;
    expect(actual).toMatchObject({ subtotal: 275000, shippingFee: 30000, total: 305000, overBudget: false });
    expect(actual.lines.find((l: { useType: string }) => l.useType === 'boardgame'))
      .toMatchObject({ selected: false, quantity: 0, lineTotal: 0 });
    evidence.controls.push({ name: 'Optional item not selected', input, httpStatus: response.status, actual });
  });
});
