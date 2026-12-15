export type PromotionDetail = {
  id: string; title: string; subtitle: string | null; description: string | null; terms: string | null;
  imageUrl: string | null; linkUrl: string | null; startsAt: string | null; endsAt: string | null;
  voucher: { code: string; description: string | null; percentOff: number | null; amountOff: number | null;
    maxDiscount: number | null; minOrderValue: number | null; perUserLimit: number | null;
    startsAt: string; endsAt: string; available: boolean } | null;
};
export function promotionDestination(value: string | null, id: string): string | null {
  if (!value || !/^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(value)) return null;
  const url = new URL(value, 'https://dayora.invalid');
  if (url.origin !== 'https://dayora.invalid' || url.pathname === '/uu-dai/' + encodeURIComponent(id)) return null;
  return url.pathname + url.search + url.hash;
}
export function promotionImage(value: string | null): string | null {
  return value && (/^\/(?!\/)/.test(value) || /^https:\/\//i.test(value)) ? value : null;
}
