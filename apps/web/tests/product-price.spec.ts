// Kiểm tra giá bán và nhãn giảm giá trên thẻ sản phẩm cùng lấy từ biến thể có giá bán hợp lệ thấp nhất.

import { describe, expect, it } from 'vitest';
import { cardSku, discountLabel, hasSale } from '../src/lib/product-price';
import type { Sku } from '../src/lib/catalog';

describe('shared product card prices', () => {
  it.each([null, undefined, -1, NaN, Infinity, 89000, 90000, '79000'])('omits invalid/equal/higher sale %s', salePrice => {
    expect(discountLabel({ price: 89000, salePrice: salePrice as number | null })).toBeNull();
  });
  it.each([0, -1, NaN, Infinity])('omits invalid original price %s', price => {
    expect(discountLabel({ price, salePrice: 0 })).toBeNull();
  });
  it('floors a real discount rather than rounding up', () => { expect(discountLabel({ price: 89000, salePrice: 79000 })).toBe('Giảm 11%'); });
  it('labels a positive discount below one percent', () => { expect(discountLabel({ price: 10000, salePrice: 9999 })).toBe('Giảm dưới 1%'); });
  it('accepts a zero sale price and displays 100%', () => { expect(discountLabel({ price: 10000, salePrice: 0 })).toBe('Giảm 100%'); });
  it('uses the same lowest effective SKU for price and percentage', () => {
    const skus = [{ id: 'a', price: 200000, salePrice: 100000 }, { id: 'b', price: 89000, salePrice: 79000 }] as Sku[];
    const selected = cardSku({ skus })!;
    expect(selected.id).toBe('b'); expect(hasSale(selected)).toBe(true); expect(discountLabel(selected)).toBe('Giảm 11%');
  });
  it('ignores an invalid negative sale when selecting the lowest SKU', () => {
    const skus = [{ id: 'a', price: 200000, salePrice: -1 }, { id: 'b', price: 89000, salePrice: null }] as Sku[];
    expect(cardSku({ skus })?.id).toBe('b');
  });
  it('handles an empty SKU list', () => { expect(cardSku({ skus: [] })).toBeUndefined(); });
});
