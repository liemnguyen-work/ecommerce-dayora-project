/**
 * Các thao tác giỏ, tính thử đơn và lưu lựa chọn voucher tại trình duyệt.
 */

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
  pointsUsed?: number;
  pointsDiscount?: number;
  pointsToEarn?: number;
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

/**
 * Gom SKU và đơn giá kỳ vọng từ giỏ để máy chủ phát hiện giá thay đổi khi xác nhận.
 */
export const expectedOf = (cart: Cart) =>
  Array.from(new Map(cart.items.map((item) => [item.sku.id, {
    skuId: item.sku.id,
    unitPrice: item.sku.effectivePrice,
  }])).values());

/**
 * Gửi giỏ, voucher và địa chỉ để máy chủ tính lại tổng tiền.
 */
export function previewOrder(cart: Cart, voucherCode?: string, address?: ShippingAddress, pointsToUse = 0): Promise<Preview> {
  return api<Preview>('/orders/preview', {
    method: 'POST',
    body: JSON.stringify({
      voucherCode: voucherCode || undefined,
      address,
      expected: expectedOf(cart),
      pointsToUse,
    }),
  });
}

const VOUCHER_KEY = 'dayora:voucher';

/**
 * Đọc mã voucher đã lưu, xử lý an toàn khi trình duyệt không cho truy cập bộ nhớ.
 */
export function savedVoucher(): string {
  try {
    return sessionStorage.getItem(VOUCHER_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * Lưu hoặc xóa mã voucher đang chọn tại trình duyệt.
 */
export function saveVoucher(code: string): void {
  try {
    if (code) sessionStorage.setItem(VOUCHER_KEY, code);
    else sessionStorage.removeItem(VOUCHER_KEY);
  } catch {
    // Trình duyệt có thể chặn lưu mã ưu đãi khi bật chế độ riêng tư hoặc giới hạn bộ nhớ phiên.
  }
}

/**
 * Lấy giỏ hiện tại của tài khoản từ API.
 */
export function getCart(): Promise<Cart> {
  return api<Cart>('/cart');
}

/**
 * Phát sự kiện để các thành phần hiển thị giỏ tải lại dữ liệu.
 */
export function notifyCartChanged(): void {
  window.dispatchEvent(new Event('cart:changed'));
}

/**
 * Thêm SKU cùng số lượng rồi phát sự kiện giỏ đã đổi.
 */
export async function addToCart(skuId: string, quantity: number, onlyIfProductAbsent = false): Promise<Cart> {
  const cart = await api<Cart>('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ skuId, quantity, ...(onlyIfProductAbsent ? { onlyIfProductAbsent: true } : {}) }),
  });
  notifyCartChanged();
  return cart;
}

/**
 * Cập nhật số lượng một dòng giỏ thông qua API và đồng bộ các vùng liên quan.
 */
export async function updateCartItem(id: string, quantity: number): Promise<Cart> {
  const cart = await api<Cart>(`/cart/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
  notifyCartChanged();
  return cart;
}

/**
 * Xóa dòng giỏ qua API và thông báo cho các thành phần đang theo dõi giỏ.
 */
export async function removeCartItem(id: string): Promise<Cart> {
  const cart = await api<Cart>(`/cart/items/${id}`, { method: 'DELETE' });
  notifyCartChanged();
  return cart;
}
