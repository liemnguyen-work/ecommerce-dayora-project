import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { KitAiService } from './kit-ai.service.js';
import { buildKitSnapshot } from './kit-engine.js';

describe('AI-13: số lượng đã có', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('giữ 10 tờ đã khai và tính phần còn thiếu theo quy cách SKU', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    const rule = { id: 'BEACH:tissue', scenario: 'BEACH', useType: 'tissue', mode: 'personal', kind: 'ESSENTIAL', perPerson: 10 };
    const prisma = { ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: [rule] }) } };
    const response = { scenario: 'BEACH', people: 6, budget: 500000, owned: [{ useType: 'tissue', quantity: 10, quantitySpecified: true, selfProvided: true }], note: '' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(response) }] } }] }), { status: 200 })));
    const parsed = await new KitAiService(prisma as unknown as PrismaService).parse('Đi biển 6 người, đã có 10 tờ khăn giấy');
    expect(parsed.owned).toEqual([{ useType: 'tissue', quantity: 10, selfProvided: true }]);
    const result = buildKitSnapshot(parsed, [rule], [{ id: 'tissue', code: 'tissue', useType: 'tissue', scenarios: ['BEACH'], price: 1000, unitQty: 20, status: 'ACTIVE', stock: 20, reserved: 0 }], { fee: 0, freeFromValue: null });
    expect(result.lines[0]).toMatchObject({ required: 60, owned: 10, toBuy: 50, quantity: 3 });
  });
});
