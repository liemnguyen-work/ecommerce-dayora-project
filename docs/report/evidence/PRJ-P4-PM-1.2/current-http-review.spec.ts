import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';
vi.mock('../prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }));
import { PrismaService } from '../prisma/prisma.service';
import { KitAiService } from './kit-ai.service';

const observations: unknown[] = [];
const ruleId = 'PICNIC:seating';
const rules = [{ scenario: 'PICNIC', useType: 'seating', essential: true, mode: 'shared', perPerson: 1, unit: 'người' }];
const sku = (id: string, price: number) => ({ id, code: id, useType: 'seating', capacityPeople: 4, unitQty: 1, unit: 'tấm', price, salePrice: null, stock: 10, reserved: 0, status: 'ACTIVE', product: { name: id, status: 'ACTIVE', scenarios: ['PICNIC'] } });
const skus = [sku('cheap', 10000), sku('mid', 20000), sku('dear', 30000)];
const prisma = { shippingRate: { findUnique: vi.fn().mockResolvedValue({ fee: 30000, freeFromValue: null }) }, ruleSet: { findFirst: vi.fn().mockResolvedValue({ version: 1, rules }) }, sku: { findMany: vi.fn().mockResolvedValue(skus) } };
const base = { scenario: 'PICNIC', people: 4 };
const line = (skuId: string, quantity = 1) => ({ ruleId, skuId, quantity, selected: true });

describe('R05 review actual controller and service with mocked Prisma', () => {
  let app: INestApplication;
  let url: string;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [KitController], providers: [KitService, { provide: PrismaService, useValue: prisma }, { provide: KitAiService, useValue: { parse: vi.fn(), chat: vi.fn() } }] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
  });
  afterAll(async () => { writeFileSync(process.env.DAYORA_R05_REVIEW_OUTPUT || 'r05-http-observations.json', JSON.stringify(observations, null, 2)); await app?.close(); });
  async function post(route: string, body: object) {
    const response = await fetch(url + '/api/kits/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = { status: response.status, body: await response.json() };
    observations.push({ route, request: body, response: result });
    return result;
  }
  it('maps over-budget SKU replacement to HTTP 422 with ruleId', async () => {
    const r = await post('adjust', { ...base, budget: 40000, change: { ruleId, skuId: 'dear' } });
    expect(r.status).toBe(422);
    expect(r.body.ruleId).toBe(ruleId);
  });
  it('accepts replacement exactly at the budget and returns version', async () => {
    const r = await post('adjust', { ...base, budget: 60000, change: { ruleId, skuId: 'dear' } });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ total: 60000, overBudget: false, overBy: 0, ruleSetVersion: 1 });
  });
  it('keeps an initially over-budget essential kit and warns', async () => {
    const r = await post('build', { ...base, budget: 39000 });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ total: 40000, overBudget: true, overBy: 1000, complete: true });
  });
  it('accepts replacement without a budget', async () => {
    expect((await post('adjust', { ...base, change: { ruleId, skuId: 'dear' } })).status).toBe(201);
  });
  it('accepts a reduction still over budget when the old target line is supplied', async () => {
    const r = await post('adjust', { ...base, budget: 35000, lines: [line('dear')], change: { ruleId, skuId: 'mid' } });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ total: 50000, overBudget: true, overBy: 15000 });
  });
  it('must reject a lines-only quantity increase from 40000 to 50000 at budget 40000', async () => {
    const r = await post('adjust', { ...base, budget: 40000, lines: [line('cheap', 2)] });
    expect(r.status).toBe(422);
  });
  it('must retain the reduction decision when the frontend omits the old target line', async () => {
    const initial = await post('build', { ...base, budget: 35000, lines: [line('dear')] });
    expect(initial.body.total).toBe(60000);
    const r = await post('adjust', { ...base, budget: 35000, lines: [], change: { ruleId, skuId: 'mid' } });
    expect(r.status).toBe(201);
  });

  it('current frontend quantity payload sends prior lines plus change.quantity', async () => {
    const r = await post('adjust', { ...base, budget: 40000, lines: [line('cheap')], change: { ruleId, quantity: 2 } });
    expect(r.status).toBe(422);
    expect(r.body).toMatchObject({ ruleId, overBy: 10000 });
  });
  it('current frontend SKU payload retains the previous target line', async () => {
    const r = await post('adjust', { ...base, budget: 35000, lines: [line('dear')], change: { ruleId, skuId: 'mid' } });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ total: 50000, overBudget: true, overBy: 15000, ruleSetVersion: 1 });
  });
  it('source RuleSet v1 has 21 valid rules and seven use types per scenario', async () => {
    const { rules: sourceRules, validateRules } = await import('../../prisma/kit-rules-v1');
    expect(() => validateRules(sourceRules)).not.toThrow();
    expect(sourceRules).toHaveLength(21);
    for (const scenario of ['PICNIC', 'DATE', 'BEACH']) {
      expect(sourceRules.filter(r => r.scenario === scenario)).toHaveLength(7);
    }
  });
});
