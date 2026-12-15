import { api } from './api';

export interface CartSku {
  id: string;
  code: string;
  color: string;
  price: number;
  salePrice: number | null;
  effectivePrice: number;
  availableStock: number;
  inStock: boolean;
  imageUrl: string | null;
  product: {
    id: string;
    slug: string;
    name: string;
  };
}

export interface CartItem {
  id: string;
  sku: CartSku;
  quantity: number;
  kitGroupId: string;
  lineTotal: number;
}

export interface CartWarning {
  skuId: string;
  type: 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK';
}

export type PreviewWarning = CartWarning | {
  skuId: string;
  type: 'PRICE_CHANGED';
  oldPrice: number;
  newPrice: number;
  message?: string;
};

export interface Cart {
  items: CartItem[];
  subtotal: number;
  warnings: CartWarning[];
}

export interface PreviewVoucher {
  valid: boolean;
  code?: string;
  percentOff?: number | null;
  reason?: string;
  missing?: number;
  discount?: number;
}

export interface Preview {
  subtotal: number;
  saleDiscount: number;
  voucher: PreviewVoucher | null;
  shippingFee: number;
  shippingIsEstimate: boolean;
  total: number;
  warnings: PreviewWarning[];
}

export interface ShippingAddress {
  province: string;
  district: string;
}

export const expectedOf = (cart: Cart) =>
  Array.from(new Map(cart.items.map((item) => [item.sku.id, {
    skuId: item.sku.id,
    unitPrice: item.sku.effectivePrice,
  }])).values());

export function previewOrder(cart: Cart, voucherCode?: string, address?: ShippingAddress): Promise<Preview> {
  return api<Preview>('/orders/preview', {
    method: 'POST',
    body: JSON.stringify({
      voucherCode: voucherCode || undefined,
      address,
      expected: expectedOf(cart),
    }),
  });
}

const VOUCHER_KEY = 'dayora:voucher';

export function savedVoucher(): string {
  try {
    return sessionStorage.getItem(VOUCHER_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveVoucher(code: string): void {
  try {
    if (code) sessionStorage.setItem(VOUCHER_KEY, code);
    else sessionStorage.removeItem(VOUCHER_KEY);
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

export function getCart(): Promise<Cart> {
  return api<Cart>('/cart');
}

export function notifyCartChanged(): void {
  window.dispatchEvent(new Event('cart:changed'));
}

export async function addToCart(skuId: string, quantity: number, onlyIfProductAbsent = false): Promise<Cart> {
  const cart = await api<Cart>('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ skuId, quantity, ...(onlyIfProductAbsent ? { onlyIfProductAbsent: true } : {}) }),
  });
  notifyCartChanged();
  return cart;
}

export async function updateCartItem(id: string, quantity: number): Promise<Cart> {
  const cart = await api<Cart>(`/cart/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
  notifyCartChanged();
  return cart;
}

export async function removeCartItem(id: string): Promise<Cart> {
  const cart = await api<Cart>(`/cart/items/${id}`, { method: 'DELETE' });
  notifyCartChanged();
  return cart;
}
