/**
 * Xác định vùng giao hàng và mức phí tương ứng từ địa chỉ nhận hàng.
 */

export type ShippingZone = 'HCM_INNER' | 'HCM_OUTER' | 'OTHER';
export type ShippingRate = { fee: number; freeFromValue: number | null };

/**
 * Chuẩn hóa cách viết địa chỉ trước khi so khớp vùng giao hàng.
 */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/\u0110/g, 'D').toLowerCase().trim().replace(/[.\s-]+/g, ' ');
}

/**
 * Phân loại địa chỉ thành vùng nội thành, ngoại thành hoặc tỉnh khác theo quy tắc hiện hành.
 */
export function resolveShippingZone(address?: { province: string; district?: string } | null): ShippingZone | null {
  if (!address?.province.trim()) return null;
  const province = normalize(address.province);
  if (!['ho chi minh', 'tp ho chi minh', 'thanh pho ho chi minh', 'hcm', 'tphcm'].includes(province)) return 'OTHER';
  const district = normalize(address.district ?? '');
  if (/^phuong\s+\S/.test(district)) return 'HCM_INNER';
  if (/^(xa|dac khu)\s+\S/.test(district)) return 'HCM_OUTER';
  return null;
}

/**
 * Tính phí theo vùng và điều kiện miễn phí giao hàng, kiểm tra mức phí cấu hình hợp lệ.
 */
export function shippingFee(rate: ShippingRate, merchandiseTotal: number): number {
  if (!Number.isSafeInteger(rate.fee) || rate.fee < 0 || !Number.isSafeInteger(merchandiseTotal) || merchandiseTotal < 0 ||
      (rate.freeFromValue !== null && (!Number.isSafeInteger(rate.freeFromValue) || rate.freeFromValue < 0))) {
    throw new Error('Invalid shipping rate');
  }
  return rate.freeFromValue !== null && merchandiseTotal >= rate.freeFromValue ? 0 : rate.fee;
}
