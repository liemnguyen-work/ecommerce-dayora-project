import type { Product, Sku } from './catalog';

export function hasSale(sku: Pick<Sku, 'price' | 'salePrice'>): boolean {
  return Number.isFinite(sku.price) && sku.price > 0 &&
    typeof sku.salePrice === 'number' && Number.isFinite(sku.salePrice) &&
    sku.salePrice >= 0 && sku.salePrice < sku.price;
}

export function discountLabel(sku: Pick<Sku, 'price' | 'salePrice'>): string | null {
  if (!hasSale(sku)) return null;
  const percent = Math.floor((sku.price - sku.salePrice!) / sku.price * 100);
  return percent === 0 ? 'Giảm dưới 1%' : `Giảm ${percent}%`;
}

export function cardSku(product: Pick<Product, 'skus'>): Sku | undefined {
  return product.skus.reduce<Sku | undefined>((lowest, current) => {
    const price = hasSale(current) ? current.salePrice! : current.price;
    const previous = lowest && (hasSale(lowest) ? lowest.salePrice! : lowest.price);
    return previous === undefined || price < previous ? current : lowest;
  }, undefined);
}
