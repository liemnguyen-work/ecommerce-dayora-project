// Kiểm tra liên kết mua sắm và ảnh ưu đãi. Loại đường dẫn quay lại chính ưu đãi và giao thức không an toàn.

import { describe, expect, it } from 'vitest';
import { promotionDestination, promotionImage } from '../src/lib/promotions';
describe('Promotion navigation boundaries', () => {
  it('keeps configured internal scopes and rejects unsafe destinations', () => {
    expect(promotionDestination('/san-pham?scenario=PICNIC#products', 'p1')).toBe('/san-pham?scenario=PICNIC#products');
    for (const link of [null, '', '//evil.test', 'https://evil.test', '/\\evil.test', '/bad path', '/uu-dai/p1']) expect(promotionDestination(link, 'p1')).toBeNull();
  });
  it('allows local/https images without allowing script protocols', () => {
    expect(promotionImage('/home/trip-picnic.jpg')).toBe('/home/trip-picnic.jpg');
    expect(promotionImage('https://images.test/photo.png')).toBeTruthy();
    for (const value of ['javascript:alert(1)', '//bad.test', 'data:text/html,test', null]) expect(promotionImage(value)).toBeNull();
  });
});
