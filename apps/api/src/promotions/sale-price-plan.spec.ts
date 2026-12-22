/** Kiểm tra kế hoạch cập nhật giá khuyến mãi chỉ tác động đến SKU đủ điều kiện và giữ nguyên giá gốc. */

import { describe, expect, it } from 'vitest';
import { planSalePrices, type ExistingSaleSku } from './sale-price-plan';
const proposal = { code: 'DAY-TM-001', price: 149000, salePrice: 129000 };
/** Dựng SKU đang bán, chưa giảm giá và có giá gốc khớp đề xuất để làm mốc so sánh. */
const sku = (): ExistingSaleSku => ({ code: proposal.code, price: 149000, salePrice: null, status: 'ACTIVE', product: { status: 'ACTIVE' } });
describe('Reviewed sale-price data guard', () => {
  it('proposes only salePrice, without changing original price or mutating input', () => {
    const row = sku(); const original = structuredClone(row);
    expect(planSalePrices([proposal], [row])[0]).toMatchObject({ currentPrice: 149000, proposedSalePrice: 129000, action: 'UPDATE' });
    expect(row).toEqual(original);
  });
  it.each([0, -1, 149000, 150000, 1.5, Number.NaN])('rejects invalid or manufactured sale %s', salePrice => {
    expect(() => planSalePrices([{ ...proposal, salePrice }], [sku()])).toThrow();
  });
  it('rejects duplicate codes instead of applying twice', () => {
    expect(() => planSalePrices([proposal, proposal], [sku()])).toThrow();
  });
  it.each([
    { price: 179000 }, { salePrice: 119000 }, { salePrice: 139000 },
    { status: 'INACTIVE' }, { product: { status: 'INACTIVE' } },
  ])('preserves changed prices, existing sales and unavailable SKUs', patch => {
    const row = { ...sku(), ...patch };
    expect(planSalePrices([proposal], [row])[0].action).toBe('SKIP');
  });
  it('skips missing SKUs rather than creating catalog records', () => {
    expect(planSalePrices([proposal], [])[0]).toMatchObject({ action: 'SKIP', reason: 'Không tìm thấy SKU' });
  });
});
