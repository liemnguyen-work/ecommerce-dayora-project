/** Kiểm tra quy tắc R05 khi đổi món làm tổng tiền tăng, chạm ngân sách hoặc giảm nhưng vẫn vượt mức. */

import { describe, expect, it } from 'vitest';
import { buildKitSnapshot as engineBuildKitSnapshot, KitAdjustmentError, type KitRule, type KitSku } from './kit-engine.js';

/** Cố định phí giao 30.000 đồng để phần chênh lệch tổng tiền chỉ phụ thuộc vào món được đổi. */
const buildKitSnapshot = (input: Parameters<typeof engineBuildKitSnapshot>[0], rules: Parameters<typeof engineBuildKitSnapshot>[1], skus: Parameters<typeof engineBuildKitSnapshot>[2]) => engineBuildKitSnapshot(input, rules, skus, { fee: 30000, freeFromValue: null });

const rule: KitRule = { id: 'PICNIC:seating', scenario: 'PICNIC', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 };
/** Tạo hai lựa chọn có cùng sức chứa để so sánh theo giá bán thực tế sau giảm. */
const sku = (id: string, price: number, salePrice: number | null = null): KitSku => ({ id, code: id, useType: 'seating', scenarios: ['PICNIC'], price, salePrice, unitQty: 1, capacityPeople: 4, status: 'ACTIVE', stock: 10, reserved: 0 });
const skus = [sku('cheap', 10000), sku('expensive', 30000, 20000)];

describe('R05 budget when replacing an item', () => {
  it('rejects an increase above budget', () => {
    expect(() => buildKitSnapshot({ scenario: 'PICNIC', people: 4, budget: 40000, change: { ruleId: rule.id, skuId: 'expensive' } }, [rule], skus)).toThrow(KitAdjustmentError);
  });
  it('allows an increase exactly to budget', () => {
    expect(buildKitSnapshot({ scenario: 'PICNIC', people: 4, budget: 50000, change: { ruleId: rule.id, skuId: 'expensive' } }, [rule], skus)).toMatchObject({ total: 50000, overBudget: false });
  });
  it('keeps the essential item and warns when the initial kit exceeds budget', () => {
    const result = buildKitSnapshot({ scenario: 'PICNIC', people: 4, budget: 39000 }, [rule], skus);
    expect(result).toMatchObject({ total: 40000, overBudget: true, overBy: 1000, lines: [{ sku: { id: 'cheap' } }] });
  });
  it('allows reducing the total even if still over budget', () => {
    const result = buildKitSnapshot({ scenario: 'PICNIC', people: 4, budget: 35000, lines: [{ ruleId: rule.id, skuId: 'expensive', quantity: 1, selected: true }], change: { ruleId: rule.id, skuId: 'cheap' } }, [rule], skus);
    expect(result).toMatchObject({ total: 40000, overBudget: true, overBy: 5000 });
  });
  it('allows replacement without a budget', () => {
    expect(buildKitSnapshot({ scenario: 'PICNIC', people: 4, change: { ruleId: rule.id, skuId: 'expensive' } }, [rule], skus).total).toBe(50000);
  });
});
