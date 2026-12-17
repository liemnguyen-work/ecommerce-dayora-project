/**
 * Danh sách đơn của khách hàng và bản tính trước khi xác nhận checkout.
 */

import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

import { pointDiscount, EARN_SPEND } from '../loyalty/loyalty.js';
import { resolveShippingZone } from '../pricing/shipping.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CartService } from '../cart/cart.service.js';
import type { PreviewDto } from './orders.dto.js';
import {
  calculatePricing,
  PricingError,
  type PricingInput,
} from '../pricing/pricing.js';
type PreviewWarning = {
  skuId: string;
  type: string;
  message?: string;
  oldPrice?: number;
  newPrice?: number;
};

@Injectable()
export class OrdersService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartService,
  ) {}

  /**
   * Lọc đơn theo tài khoản để khách hàng chỉ nhận dữ liệu đơn của chính mình.
   */
  async list(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      select: { id: true, code: true, createdAt: true, status: true, paymentStatus: true, total: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  /**
   * Đọc lại giỏ, SKU, voucher và vùng giao hàng để tính tổng, cảnh báo thay đổi giá/tồn trước khi
   * tạo đơn.
   */
  async preview(userId: string, dto: PreviewDto) {
    // Đọc giỏ hàng thuộc đúng người dùng.
    const cart = await this.cart.get(userId);

    if (cart.items.length === 0) {
      throw new BadRequestException('Giỏ hàng trống');
    }

    // Giữ các cảnh báo tồn kho có sẵn.
    const warnings: PreviewWarning[] = [...cart.warnings];

    // Giá từ trình duyệt chỉ dùng để đối chiếu.
    const expectedPrices = new Map(
      (dto.expected ?? []).map((entry) => [
        entry.skuId,
        entry.unitPrice,
      ]),
    );

    const checkedSkus = new Set<string>();

    for (const item of cart.items) {
      if (checkedSkus.has(item.skuId)) {
        continue;
      }

      checkedSkus.add(item.skuId);

      const oldPrice = expectedPrices.get(item.skuId);
      const newPrice = item.sku.effectivePrice;

      if (
        oldPrice !== undefined &&
        oldPrice !== newPrice
      ) {
        warnings.push({
          skuId: item.skuId,
          type: 'PRICE_CHANGED',
          message: 'Giá sản phẩm đã thay đổi',
          oldPrice,
          newPrice,
        });
      }
    }
const lines = cart.items;

const items = lines.map((item) => ({
  price: item.sku.price,
  salePrice: item.sku.salePrice,
  quantity: item.quantity,
}));
const zone = resolveShippingZone(dto.address);
const rate = await this.prisma.shippingRate.findUnique({ where: { zone: zone ?? 'HCM_OUTER' } });
if (!rate) throw new ServiceUnavailableException('Shipping rate unavailable');

const base: PricingInput = {
  items,
  zone,
  shippingRate: rate,
  now: new Date(),
};

let pricing = calculatePricing(base);

let voucher: {
  valid: boolean;
  code?: string;
  percentOff?: number | null;
  reason?: string;
  minOrder?: number;
  missing?: number;
  error?: { code: string; minOrder: number; missing: number };
  discount?: number;
} | null = null;

const voucherCode = dto.voucherCode?.trim().toUpperCase();
if (voucherCode) {
  const found = await this.prisma.voucher.findUnique({
    where: { code: voucherCode },
  });

  if (!found) {
    voucher = {
      valid: false,
      code: voucherCode,
      reason: 'Không tìm thấy voucher',
    };
  } else {
 const [usedCount, userUsedCount] = await Promise.all([
  this.prisma.voucherUsage.count({
    where: {
      voucherId: found.id,
    },
  }),
  this.prisma.voucherUsage.count({
    where: {
      voucherId: found.id,
      userId,
    },
  }),
]);
    try {
  pricing = calculatePricing({
  ...base,
  voucher: {
    ...found,
    usedCount,
    userUsedCount,
  },
});
      voucher = {
        valid: true,
        code: found.code,
        percentOff: found.percentOff,
        discount: pricing.discount,
      };
    } catch (error) {
      if (!(error instanceof PricingError)) {
        throw error;
      }

      if (!error.code.startsWith('VOUCHER_')) {
        throw error;
      }

      const minimum = error.code === 'VOUCHER_MINIMUM' ? error.details : undefined;
      voucher = {
        valid: false,
        code: found.code,
        percentOff: found.percentOff,
        reason: minimum ? `Cần thêm ${new Intl.NumberFormat('vi-VN').format(minimum.missing)} ₫ để dùng mã ${found.code}` : error.message,
        ...(minimum ? { minOrder: minimum.minOrder, missing: minimum.missing, error: { code: error.code, ...minimum } } : {}),
      };
    }
  }
}

const subtotal = pricing.subtotal;
const saleDiscountValue = items.reduce(
  (sum, item) => sum + BigInt(item.price - (item.salePrice ?? item.price)) * BigInt(item.quantity),
  0n,
);
if (saleDiscountValue > BigInt(Number.MAX_SAFE_INTEGER)) {
  throw new PricingError('INVALID_INPUT', 'Sale discount exceeds safe integer range');
}
const saleDiscount = Number(saleDiscountValue);
const shippingFee = pricing.shippingFee;
const shippingIsEstimate = pricing.shippingEstimated;
const pointsToUse = dto.pointsToUse ?? 0;
const balance = pointsToUse > 0 ? (await this.prisma.user.findUnique({ where: { id: userId }, select: { loyaltyPoints: true } }))?.loyaltyPoints ?? 0 : 0;
const pointsDiscount = pointDiscount(pointsToUse, balance, pricing.merchandiseTotal);
const total = pricing.total - pointsDiscount;
return {
  lines,
  subtotal,
  saleDiscount,
  pointsUsed: pointsToUse,
  pointsDiscount,
  pointsToEarn: Math.floor((pricing.merchandiseTotal - pointsDiscount) / EARN_SPEND),
  voucher,
  shippingFee,
  shippingIsEstimate,
  zone,
  total,
  warnings,
};
  }
}
