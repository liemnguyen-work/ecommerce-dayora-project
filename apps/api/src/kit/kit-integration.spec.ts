/** Kiểm tra việc chọn và đổi SKU theo công dụng, tình huống, sức chứa và tồn kho sau khi trừ số đang giữ. */

import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdjustKitDto } from './kit.dto.js';
import { buildKitSnapshot as engineBuildKitSnapshot, eligible, KitAdjustmentError, type KitRule, type KitSku } from './kit-engine.js';

/** Dùng phí giao cố định khi tính bộ để kết quả không phụ thuộc bảng phí bên ngoài. */
const buildKitSnapshot = (input: Parameters<typeof engineBuildKitSnapshot>[0], rules: Parameters<typeof engineBuildKitSnapshot>[1], skus: Parameters<typeof engineBuildKitSnapshot>[2]) => engineBuildKitSnapshot(input, rules, skus, { fee: 30000, freeFromValue: null });

const rule: KitRule = { id: 'PICNIC:seating', scenario: 'PICNIC', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 };
const sku: KitSku = { id: 'seat', code: 'seat', useType: 'seating', scenarios: ['PICNIC'], price: 10, unitQty: 1, capacityPeople: 4, status: 'ACTIVE', stock: 2, reserved: 0 };

describe('Kit service integration', () => {
  it('filters SKUs by use, status, capacity and available stock', () => {
    expect(eligible(rule, [sku, { ...sku, id: 'wrong', useType: 'other' }, { ...sku, id: 'held', reserved: 2 }, { ...sku, id: 'inactive', status: 'INACTIVE' }, { ...sku, id: 'capacity', capacityPeople: 0 }]).map((item) => item.id)).toEqual(['seat']);
  });
  it('applies change to an existing line and rejects an invalid SKU', () => {
    const input = { scenario: 'PICNIC', people: 4, lines: [{ ruleId: rule.id, quantity: 1, selected: true }], change: { ruleId: rule.id, skuId: 'wrong' } };
    expect(() => buildKitSnapshot(input, [rule], [sku])).toThrow(KitAdjustmentError);
    expect(buildKitSnapshot({ ...input, change: { ruleId: rule.id, skuId: 'seat' } }, [rule], [sku]).lines[0].sku?.id).toBe('seat');
  });
  it('rejects a SKU outside the scenario for options, build and change', () => {
    const other = { ...sku, scenarios: ['DATE'] };
    expect(eligible(rule, [other])).toEqual([]);
    expect(buildKitSnapshot({ scenario: 'PICNIC', people: 4 }, [rule], [other]).lines[0].sku).toBeNull();
    expect(() => buildKitSnapshot({ scenario: 'PICNIC', people: 4, change: { ruleId: rule.id, skuId: other.id } }, [rule], [other])).toThrow(KitAdjustmentError);
  });
  it('keeps cloth away from tissue and rounds rolls after owned items', () => {
    const tissue = { ...rule, id: 'PICNIC:tissue', useType: 'tissue', mode: 'personal', perPerson: 5 };
    const paper = { ...sku, id: 'paper', useType: 'tissue', unitQty: 10 };
    const cloth = { ...sku, id: 'cloth', useType: 'cleaning', unitQty: 1 };
    expect(eligible(tissue, [cloth, paper]).map((item) => item.id)).toEqual(['paper']);
    const result = buildKitSnapshot({ scenario: 'PICNIC', people: 4, owned: [{ useType: 'tissue', quantity: 7 }] }, [tissue], [cloth, paper]);
    expect(result.lines[0]).toMatchObject({ toBuy: 13, quantity: 2, sku: { id: 'paper' } });
    expect(() => buildKitSnapshot({ scenario: 'PICNIC', people: 4, change: { ruleId: tissue.id, skuId: 'cloth' } }, [tissue], [cloth, paper])).toThrow(KitAdjustmentError);
  });
  it('validates the nested change payload', async () => {
    const dto = plainToInstance(AdjustKitDto, { scenario: 'PICNIC', people: 4, change: { ruleId: rule.id, skuId: '' } });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
