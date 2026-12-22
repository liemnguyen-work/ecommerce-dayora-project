/** Kiểm tra số lượng mua tối thiểu sau khi trừ đồ đã có hoặc đổi sang SKU có sức chứa khác. */

import { describe, expect, it } from 'vitest';
import { buildKitSnapshot, KitAdjustmentError, type KitInput, type KitRule, type KitSku } from './kit-engine';
const shipping = { fee: 30000, freeFromValue: null };
/** Tạo quy tắc thiết yếu với chế độ tính và định mức theo người có thể thay đổi. */
const rule = (mode = 'personal', perPerson = 1): KitRule => ({ id: 'PICNIC:test', scenario: 'PICNIC', useType: 'test', mode, kind: 'ESSENTIAL', perPerson });
/** Điều chỉnh quy cách hoặc sức chứa của cùng một SKU để thử cách xác định mức tối thiểu. */
const sku = (unitQty = 1, capacityPeople = 4): KitSku => ({ id: 'sku', code: 'sku', useType: 'test', scenarios: ['PICNIC'], price: 10000, unitQty, capacityPeople, status: 'ACTIVE', stock: 100, reserved: 0 });
/** Khai báo số người và số đồ khách đã có để tính phần còn thiếu. */
const input = (people: number, owned = 0): KitInput => ({ scenario: 'PICNIC', people, owned: [{ useType: 'test', quantity: owned, capacityPeople: 1 }] });

describe('kit lower bound uses the existing coverage calculation', () => {
  it.each([
    ['personal', 1, 3, 0, 1, 4, 3],
    ['personal', 1, 3, 1, 1, 4, 2],
    ['shared', 1, 3, 0, 1, 4, 1],
    ['shared', 1, 5, 0, 1, 4, 2],
    ['personal', 10, 3, 10, 20, 4, 1],
    ['personal', 10, 5, 0, 20, 4, 3],
  ] as const)('%s, perPerson=%s, people=%s, owned=%s, pack=%s, capacity=%s gives min=%s', (mode, perPerson, people, owned, pack, capacity, minimum) => {
    const rules = [rule(mode, perPerson)]; const skus = [sku(pack, capacity)]; const before = input(people, owned);
    const snapshot = buildKitSnapshot(before, rules, skus, shipping);
    expect(snapshot.lines[0]).toMatchObject({ minimumQuantity: minimum, quantity: minimum });
    const change = { ruleId: rules[0].id, quantity: minimum };
    const lines = [{ ruleId: rules[0].id, skuId: 'sku', quantity: minimum + 1, selected: true }];
    expect(buildKitSnapshot({ ...before, lines, change }, rules, skus, shipping).lines[0].quantity).toBe(minimum);
    expect(() => buildKitSnapshot({ ...before, lines, change: { ...change, quantity: minimum - 1 } }, rules, skus, shipping)).toThrow(KitAdjustmentError);
  });
  it('returns no purchase minimum for an unselected/fully supplied line', () => {
    expect(buildKitSnapshot(input(3, 3), [rule()], [sku()], shipping).lines[0]).toMatchObject({ quantity: 0, minimumQuantity: 0 });
  });
  it('keeps the one-item UI floor for extra purchases when already supplied', () => {
    const result = buildKitSnapshot({ ...input(3, 3), lines: [{ ruleId: 'PICNIC:test', skuId: 'sku', quantity: 1, selected: true }] }, [rule()], [sku()], shipping);
    expect(result.lines[0]).toMatchObject({ minimumQuantity: 1, quantity: 1, toBuy: 0 });
  });
  it('recalculates the lower bound after switching to a different capacity', () => {
    const result = buildKitSnapshot({ ...input(3), lines: [{ ruleId: 'PICNIC:test', skuId: 'sku', quantity: 1, selected: true }], change: { ruleId: 'PICNIC:test', skuId: 'two-seats' } }, [rule('shared')], [sku(), { ...sku(1, 2), id: 'two-seats', code: 'two-seats' }], shipping);
    expect(result.lines[0]).toMatchObject({ quantity: 2, minimumQuantity: 2 });
  });
});
