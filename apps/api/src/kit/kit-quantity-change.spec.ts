/** Kiểm tra giới hạn ngân sách khi tăng hoặc giảm số lượng và cách tính lại số lượng khi đổi biến thể. */

import { describe, expect, it } from 'vitest';
import { buildKitSnapshot as engineBuildKitSnapshot, KitAdjustmentError, type KitInput, type KitRule, type KitSku } from './kit-engine.js';

/** Tính tổng gồm phí giao 30.000 đồng để kiểm tra các trường hợp sát ngưỡng ngân sách. */
const buildKitSnapshot = (input: Parameters<typeof engineBuildKitSnapshot>[0], rules: Parameters<typeof engineBuildKitSnapshot>[1], skus: Parameters<typeof engineBuildKitSnapshot>[2]) => engineBuildKitSnapshot(input, rules, skus, { fee: 30000, freeFromValue: null });

const rule: KitRule = { id: 'PICNIC:seating', scenario: 'PICNIC', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 };
const sku: KitSku = { id: 'seat', code: 'seat', useType: 'seating', scenarios: ['PICNIC'], price: 10000, unitQty: 1, capacityPeople: 4, status: 'ACTIVE', stock: 10, reserved: 0 };
/** Dựng bộ trước khi chỉnh với số lượng đã chọn để so sánh mức tăng giảm tổng tiền. */
const previous = (quantity: number): KitInput => ({ scenario: 'PICNIC', people: 4, budget: 40000, lines: [{ ruleId: rule.id, skuId: sku.id, quantity, selected: true }] });

describe('R05 quantity changes', () => {
  it('rejects increasing quantity from 1 to 2 when total rises above budget with ruleId', () => {
    try {
      buildKitSnapshot({ ...previous(1), change: { ruleId: rule.id, quantity: 2 } }, [rule], [sku]);
      expect.fail('Expected KitAdjustmentError');
    } catch (error) {
      expect(error).toBeInstanceOf(KitAdjustmentError);
      expect(error).toMatchObject({ ruleId: rule.id });
    }
  });
  it('allows increasing quantity when total equals budget', () => {
    expect(buildKitSnapshot({ ...previous(1), budget: 50000, change: { ruleId: rule.id, quantity: 2 } }, [rule], [sku])).toMatchObject({ total: 50000, overBudget: false, lines: [{ quantity: 2 }] });
  });
  it('allows reducing quantity from 3 to 2 even when still above budget', () => {
    expect(buildKitSnapshot({ ...previous(3), change: { ruleId: rule.id, quantity: 2 } }, [rule], [sku])).toMatchObject({ total: 50000, overBudget: true, lines: [{ quantity: 2 }] });
  });
  it('allows an over-budget initial kit without a change', () => {
    expect(buildKitSnapshot(previous(2), [rule], [sku])).toMatchObject({ total: 50000, overBudget: true });
  });
  it('recalculates quantity when replacing SKU and honors an explicit quantity', () => {
    const other = { ...sku, id: 'other', code: 'other', price: 5000 };
    const first = buildKitSnapshot({ ...previous(2), change: { ruleId: rule.id, skuId: other.id } }, [rule], [sku, other]);
    expect(first.lines[0]).toMatchObject({ sku: { id: 'other' }, quantity: 1 });
    const second = buildKitSnapshot({ ...previous(2), change: { ruleId: rule.id, skuId: other.id, quantity: 2 } }, [rule], [sku, other]);
    expect(second.lines[0]).toMatchObject({ sku: { id: 'other' }, quantity: 2 });
  });
  it('rejects missing changes and invalid quantities', () => {
    for (const change of [{ ruleId: rule.id }, { ruleId: rule.id, quantity: -1 }, { ruleId: rule.id, quantity: 0 }, { ruleId: rule.id, quantity: 1.5 }, { ruleId: rule.id, quantity: 11 }]) {
      expect(() => buildKitSnapshot({ ...previous(1), change }, [rule], [sku])).toThrow(KitAdjustmentError);
    }
  });
});
