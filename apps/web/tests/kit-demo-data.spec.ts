// Đối chiếu các bộ minh họa trên trang chủ với nhu cầu thiết yếu và ngân sách. Phí giao chỉ được cộng một lần.

import { describe, expect, it } from 'vitest';
import { demoTotals, kitDemos, type DemoItem } from '../src/components/home/kit-demo-data';

describe('home kit illustrations', () => {
  it.each(kitDemos)('$scenario covers its essential uses without placeholder rows', demo => {
    const required = ['seating', 'drink_personal', 'tissue', 'trash_bag', ...(demo.scenario === 'PICNIC' ? ['food_container'] : [])];
    expect(new Set(demo.items.map(item => item.type))).toEqual(new Set(required));
    expect(new Set(demo.items.map(item => item.skuCode)).size).toBe(demo.items.length);
    for (const item of demo.items) { expect(item.quantity).toBeGreaterThan(0); expect(Number.isInteger(item.quantity)).toBe(true); expect(item.unitPrice).toBeGreaterThan(0); }
    const totals = demoTotals(demo.items);
    if (demo.budget !== null) expect(totals.total).toBeLessThanOrEqual(demo.budget);
  });
  it('multiplies quantity once and adds delivery once', () => {
    const item = { unitPrice: 129000, quantity: 5 } as DemoItem;
    expect(demoTotals([item])).toEqual({ subtotal: 645000, shipping: 30000, total: 675000 });
    expect(demoTotals([{ ...item, quantity: 1 }]).subtotal).toBe(129000);
  });
});
