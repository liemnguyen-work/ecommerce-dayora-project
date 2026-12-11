export type ShippingZone = 'HCM_INNER' | 'HCM_OUTER' | 'OTHER';
export type ShippingRate = { fee: number; freeFromValue: number | null };

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/\u0110/g, 'D').toLowerCase().trim().replace(/[.\s-]+/g, ' ');
}

export function resolveShippingZone(address?: { province: string; district?: string } | null): ShippingZone | null {
  if (!address?.province.trim()) return null;
  const province = normalize(address.province);
  if (!['ho chi minh', 'tp ho chi minh', 'thanh pho ho chi minh', 'hcm', 'tphcm'].includes(province)) return 'OTHER';
  const district = normalize(address.district ?? '');
  if (/^phuong\s+\S/.test(district)) return 'HCM_INNER';
  if (/^(xa|dac khu)\s+\S/.test(district)) return 'HCM_OUTER';
  return null;
}

export function shippingFee(rate: ShippingRate, merchandiseTotal: number): number {
  if (!Number.isSafeInteger(rate.fee) || rate.fee < 0 || !Number.isSafeInteger(merchandiseTotal) || merchandiseTotal < 0 ||
      (rate.freeFromValue !== null && (!Number.isSafeInteger(rate.freeFromValue) || rate.freeFromValue < 0))) {
    throw new Error('Invalid shipping rate');
  }
  return rate.freeFromValue !== null && merchandiseTotal >= rate.freeFromValue ? 0 : rate.fee;
}
