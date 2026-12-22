/** Kiểm tra cách xác định vùng giao theo địa chỉ và áp dụng ngưỡng miễn phí trên tiền hàng sau giảm. */

import { describe, expect, it } from 'vitest';
import { resolveShippingZone, shippingFee } from './shipping.js';

describe('shipping zones and rates', () => {
  it.each([
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: 'Ph\u01b0\u1eddng B\u1ebfn Ngh\u00e9' }, 'HCM_INNER'],
    [{ province: 'TP. H\u1ed3 Ch\u00ed Minh', district: 'X\u00e3 B\u00ecnh Ch\u00e1nh' }, 'HCM_OUTER'],
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: '\u0110\u1eb7c khu C\u1ea7n Gi\u1edd' }, 'HCM_OUTER'],
    [{ province: 'H\u00e0 N\u1ed9i', district: 'Ph\u01b0\u1eddng C\u1eeda Nam' }, 'OTHER'],
    [{ province: 'H\u1ed3 Ch\u00ed Minh', district: '-' }, null],
  ])('resolves %j as %s', (address, zone) => { expect(resolveShippingZone(address)).toBe(zone); });
  it('calculates from configured fees and free threshold after discount', () => {
    expect(shippingFee({ fee: 20000, freeFromValue: 500000 }, 499999)).toBe(20000);
    expect(shippingFee({ fee: 30000, freeFromValue: 500000 }, 500000)).toBe(0);
    expect(shippingFee({ fee: 40000, freeFromValue: null }, 500000)).toBe(40000);
    expect(shippingFee({ fee: 17000, freeFromValue: 600000 }, 500000)).toBe(17000);
  });
});
