import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdjustKitDto } from './kit.dto.js';
import { buildKitSnapshot, eligible, KitAdjustmentError, type KitRule, type KitSku } from './kit-engine.js';

const rule: KitRule = { id: 'PICNIC:seating', scenario: 'PICNIC', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 };
const sku: KitSku = { id: 'seat', code: 'seat', useType: 'seating', price: 10, unitQty: 1, capacityPeople: 4, status: 'ACTIVE', stock: 2, reserved: 0 };

describe('Kit service integration', () => {
  it('filters SKUs by use, status, capacity and available stock', () => {
    expect(eligible(rule, [sku, { ...sku, id: 'wrong', useType: 'other' }, { ...sku, id: 'held', reserved: 2 }, { ...sku, id: 'inactive', status: 'INACTIVE' }, { ...sku, id: 'capacity', capacityPeople: 0 }]).map((item) => item.id)).toEqual(['seat']);
  });
  it('applies change to an existing line and rejects an invalid SKU', () => {
    const input = { scenario: 'PICNIC', people: 4, lines: [{ ruleId: rule.id, quantity: 1, selected: true }], change: { ruleId: rule.id, skuId: 'wrong' } };
    expect(() => buildKitSnapshot(input, [rule], [sku])).toThrow(KitAdjustmentError);
    expect(buildKitSnapshot({ ...input, change: { ruleId: rule.id, skuId: 'seat' } }, [rule], [sku]).lines[0].sku?.id).toBe('seat');
  });
  it('validates the nested change payload', async () => {
    const dto = plainToInstance(AdjustKitDto, { scenario: 'PICNIC', people: 4, change: { ruleId: rule.id, skuId: '' } });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
