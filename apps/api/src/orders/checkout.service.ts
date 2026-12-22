/**
 * Giao dịch tạo/hủy đơn, giữ tồn, hết hạn giữ hàng và lưu thông tin giao dịch tại thời điểm chốt.
 */

import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { redeemPoints, refundPoints } from '../loyalty/loyalty.js';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculatePricing, PricingError } from '../pricing/pricing.js';
import { shippingFee } from '../pricing/shipping.js';
import { OrdersService } from './orders.service.js';
import type { ExpectedDto, AddressDto } from './orders.dto.js';

type Recipient = AddressDto & {
  name: string;
  phone: string;
  address: string;
};

export type CreateOrderInput = {
  recipient: Recipient;
  expected: ExpectedDto[];
  expectedTotal: number;
  voucherCode?: string;
  pointsToUse?: number;
};

@Injectable()
export class CheckoutService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CheckoutService.name);
  private timer?: ReturnType<typeof setInterval>;
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  /**
   * Đọc chi tiết theo cả ID đơn và ID người dùng để kiểm soát quyền sở hữu dữ liệu.
   */
  async detail(userId: string, id: string) {
    if (typeof userId !== 'string' || !userId.trim()) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: {
        items: true,
        voucherUsage: {
          include: {
            voucher: {
              select: { code: true },
            },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return {
      ...order,
      voucherCode: order.voucherCode,
    };
  }
  /**
   * Cập nhật trạng thái đơn và giải phóng tồn, lượt voucher trong cùng giao dịch để tránh trả hàng
   * hai lần.
   */
  private async release(tx: Prisma.TransactionClient, id: string, userId?: string, expired = false) {
    const order = await tx.order.findFirst({
      where: { id, userId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const changed = await tx.order.updateMany({
      where: { id, userId, status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', ...(expired ? { reserveExpiresAt: { lte: new Date() } } : {}) },
      data: expired ? { status: 'CANCELLED', paymentStatus: 'EXPIRED' } : { status: 'CANCELLED' },
    });
    if (changed.count !== 1) throw new ConflictException('Đơn không thể hủy');

    const items = [...order.items].sort((a, b) => a.skuId.localeCompare(b.skuId));
    for (const item of items) {
      const released = await tx.sku.updateMany({
        where: { id: item.skuId, reserved: { gte: item.quantity } },
        data: { reserved: { decrement: item.quantity } },
      });
      if (released.count !== 1) {
        throw new ConflictException('Không thể trả tồn kho đã giữ');
      }
    }
    await refundPoints(tx, order);
    await tx.voucherUsage.deleteMany({ where: { orderId: id } });
    await tx.payment.updateMany({
      where: { orderId: id, status: 'UNPAID' },
      data: { status: 'EXPIRED' },
    });
    await tx.orderStatusLog.create({
      data: {
        orderId: id,
        field: 'status',
        fromValue: order.status,
        toValue: 'CANCELLED',
        actorId: expired ? null : (userId ?? null),
        note: expired ? 'EXPIRED: quá 15 phút chưa thanh toán' : 'Khách hủy',
      },
    });

    if (expired) {
      await tx.orderStatusLog.create({
        data: {
          orderId: id,
          field: 'paymentStatus',
          fromValue: order.paymentStatus,
          toValue: 'EXPIRED',
          actorId: null,
          note: 'EXPIRED: quá 15 phút chưa thanh toán',
        },
      });
    }}
  /**
   * Khởi động tác vụ định kỳ xử lý đơn quá thời hạn giữ hàng.
   */
  onModuleInit() {
    if (process.env.DISABLE_ORDER_EXPIRY !== '1') {
      this.timer = setInterval(() => {
        void this.expireStaleOrders().catch((error: unknown) =>
          this.logger.error('Không thể xử lý đơn hết hạn', error),
        );
      }, 60_000);
    }
  }

  /**
   * Dừng bộ hẹn giờ khi module bị hủy để không để lại tác vụ chạy nền.
   */
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * Tìm đơn giữ hàng quá hạn và giải phóng từng đơn bằng giao dịch có kiểm tra trạng thái.
   */
  async expireStaleOrders() {
    const orders = await this.prisma.order.findMany({
      where: { status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', reserveExpiresAt: { lte: new Date() } },
      select: { id: true },
    });
    for (const order of orders) {
      try {
        await this.prisma.$transaction((tx) => this.release(tx, order.id, undefined, true));
      } catch (error) {
        this.logger.error(`Không thể xử lý đơn hết hạn ${order.id}`, error);
      }
    }
  }
  /**
   * Hủy đơn thuộc khách hàng hiện tại và trả phần tài nguyên đang giữ theo quy tắc nghiệp vụ.
   */
  async cancel(userId: string, id: string) {
    if (typeof userId !== 'string' || !userId.trim()) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    await this.prisma.$transaction((tx) => this.release(tx, id, userId));
    return this.detail(userId, id);
  }

  /**
   * Tính lại giá, phí giao, voucher và phiên bản Kit, giữ SKU bằng cập nhật có điều kiện rồi tạo
   * đơn cùng các dòng dữ liệu chốt.
   */
  async create(userId: string, dto: CreateOrderInput) {
    const voucherCode = dto.voucherCode?.trim().toUpperCase();
    // Tính lại tiền tại máy chủ trước khi giữ hàng. Dữ liệu kỳ vọng chỉ dùng để phát hiện thay đổi cần khách xác nhận.
    const preview = await this.orders.preview(userId, {
      voucherCode,
      address: dto.recipient,
      expected: dto.expected,
      pointsToUse: dto.pointsToUse,
    });
    const shippingZone = preview.zone;

    if (preview.warnings.some((warning) => warning.type === 'OUT_OF_STOCK' || warning.type === 'INSUFFICIENT_STOCK')) {
      throw new ConflictException({ code: 'OUT_OF_STOCK' });
    }

if (shippingZone === null) {
  throw new BadRequestException('Thiếu thông tin vùng giao hàng');
}
    const expectedPrices = new Map(dto.expected.map((entry) => [entry.skuId, entry.unitPrice]));
    if (
      preview.zone == null ||
      preview.warnings.length > 0 ||
      preview.total !== dto.expectedTotal ||
      (voucherCode != null && !preview.voucher?.valid) ||
      expectedPrices.size !== dto.expected.length ||
      preview.lines.some((line) => expectedPrices.get(line.skuId) !== line.sku.effectivePrice) ||
      expectedPrices.size !== new Set(preview.lines.map((line) => line.skuId)).size
    ) {
      throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
    }


    return this.prisma.$transaction(async (tx) => {
      const cartItems = await tx.cartItem.findMany({
        where: { cart: { userId } },
        include: { sku: { include: { product: true } } },
      });
      const previewById = new Map(preview.lines.map((line) => [line.id, line]));
      if (
        cartItems.length !== preview.lines.length ||
        cartItems.some((item) => {
          const line = previewById.get(item.id);
          return !line || item.skuId !== line.skuId ||
            item.quantity !== line.quantity || item.kitGroupId !== line.kitGroupId;
        })
      ) {
        throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
      }

      const kitItems = cartItems.filter((item) => item.kitGroupId !== 'SINGLE');
      if (kitItems.length) {
        // Dùng cùng khóa nghiệp vụ với thao tác phát hành RuleSet để checkout kiểm tra nhất quán phiên bản quy tắc.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(704002)`;
        const current = await tx.ruleSet.findFirst({
          where: { status: 'PUBLISHED' }, orderBy: { version: 'desc' }, select: { version: true },
        });
        if (!current) throw new ConflictException({ code: 'RULESET_UNAVAILABLE' });
        for (const item of kitItems) {
          if (item.ruleSetVersion !== current.version) {
            throw new ConflictException({ code: 'RULESET_CHANGED', oldVersion: item.ruleSetVersion, newVersion: current.version });
          }
          if (!item.kitSnapshot) throw new ConflictException({ code: 'KIT_SNAPSHOT_REQUIRED' });
        }
      }

      const shippingRate = await tx.shippingRate.findUnique({ where: { zone: shippingZone } });
      if (!shippingRate) throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
      const currentShipping = shippingFee(shippingRate, preview.subtotal - (preview.voucher?.discount ?? 0));
      if (currentShipping !== preview.shippingFee) throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });

      let voucherId: string | undefined;
      let discount = 0;
      // Khóa voucher trước khi đếm lượt dùng và ghi lượt mới để các đơn đồng thời không vượt giới hạn.
      if (voucherCode) {
        await tx.$queryRaw`SELECT "id" FROM "Voucher" WHERE "code" = ${voucherCode} FOR UPDATE`;
        const voucher = await tx.voucher.findUnique({ where: { code: voucherCode } });
        if (!voucher) {
          throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
        }
        const usedCount = await tx.voucherUsage.count({ where: { voucherId: voucher.id } });
        const userUsedCount = await tx.voucherUsage.count({ where: { voucherId: voucher.id, userId } });
        try {
          const pricing = calculatePricing({
            items: preview.lines.map((line) => ({
              price: line.sku.price,
              salePrice: line.sku.salePrice,
              quantity: line.quantity,
            })),
            voucher: { ...voucher, usedCount, userUsedCount },
            shippingRate,
            now: new Date(),
          });
          if (
            pricing.subtotal !== preview.subtotal ||
            pricing.discount !== preview.voucher?.discount ||
            pricing.merchandiseTotal + preview.shippingFee - (preview.pointsDiscount ?? 0) !== preview.total
          ) {
            throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
          }
          discount = pricing.discount;
          voucherId = voucher.id;
        } catch (error) {
          if (error instanceof PricingError && error.code.startsWith('VOUCHER_')) {
            throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
          }
          throw error;
        }
      }

      const quantities = new Map<string, number>();
      for (const line of preview.lines) {
        quantities.set(line.skuId, (quantities.get(line.skuId) ?? 0) + line.quantity);
      }
      // Giữ hàng bằng cập nhật có điều kiện trên tồn khả dụng, giá và trạng thái. Nếu một SKU không còn khớp thì toàn bộ giao dịch bị hoàn tác.
      for (const [skuId, quantity] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
        const line = preview.lines.find((entry) => entry.skuId === skuId)!;
        const changed = await tx.$executeRaw`
          UPDATE "Sku" SET "reserved" = "reserved" + ${quantity}
          WHERE "id" = ${skuId} AND "status" = 'ACTIVE'
          AND "stock" - "reserved" >= ${quantity}
          AND "price" = ${line.sku.price}
          AND "salePrice" IS NOT DISTINCT FROM ${line.sku.salePrice}
          AND EXISTS (SELECT 1 FROM "Product" WHERE "Product"."id" = "Sku"."productId" AND "Product"."status" = 'ACTIVE')
        `;
        if (changed !== 1) {
          throw new ConflictException({ code: 'OUT_OF_STOCK' });
        }
      }

      // Lưu bản chụp giá và thông tin bộ vào đơn. Giá hoặc quy tắc thay đổi sau này không sửa lại đơn đã tạo.
      const order = await tx.order.create({
        data: {
          code: randomUUID(),
          userId,
          status: 'PENDING_PAYMENT',
          recipientName: dto.recipient.name,
          recipientPhone: dto.recipient.phone,
          address: dto.recipient.address,
          province: dto.recipient.province,
          district: dto.recipient.district ?? null,
          shippingZone,
          voucherCode: voucherId ? voucherCode : null,
          loyaltyEligible: true,
          pointsUsed: dto.pointsToUse ?? 0,
          pointsDiscount: preview.pointsDiscount ?? 0,
          subtotal: preview.subtotal,
          discount,
          shippingFee: preview.shippingFee,
          total: preview.total,
          reserveExpiresAt: new Date(Date.now() + 15 * 60_000),
          items: {
            create: preview.lines.map((line) => ({
              skuId: line.skuId,
              productName: line.sku.product.name,
              skuCode: line.sku.code,
              color: line.sku.color,
              unitSnapshot: line.sku.unit,
              unitPrice: line.sku.effectivePrice,
              quantity: line.quantity,
              lineTotal: line.lineTotal,
              kitGroupId: line.kitGroupId,
              // Nguồn đã kiểm tra ở bước thêm giỏ, không nhận mã AI từ body tạo đơn.
              ...(cartItems.find((item) => item.id === line.id)?.aiInteractionId
                ? { aiInteractionId: cartItems.find((item) => item.id === line.id)!.aiInteractionId } : {}),
              ruleSetVersion: cartItems.find((item) => item.id === line.id)?.ruleSetVersion ?? null,
              ...(cartItems.find((item) => item.id === line.id)?.kitSnapshot != null
                ? { kitSnapshot: cartItems.find((item) => item.id === line.id)!.kitSnapshot as Prisma.InputJsonValue } : {}),
            })),
          },
        },
        include: { items: true },
      });
      await redeemPoints(tx, userId, order.id, dto.pointsToUse ?? 0);
      // Đơn được đổi điểm toàn phần và miễn phí giao không cần tạo giao dịch chuyển khoản 0 đồng.
      if (order.total === 0) {
        for (const [skuId, quantity] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
          const paid = await tx.sku.updateMany({ where: { id: skuId, stock: { gte: quantity }, reserved: { gte: quantity } }, data: { stock: { decrement: quantity }, reserved: { decrement: quantity } } });
          if (paid.count !== 1) throw new ConflictException({ code: 'OUT_OF_STOCK' });
        }
        await tx.order.update({ where: { id: order.id }, data: { status: 'CONFIRMED', paymentStatus: 'PAID' } });
        order.status = 'CONFIRMED'; order.paymentStatus = 'PAID';
        await tx.orderStatusLog.create({ data: { orderId: order.id, field: 'paymentStatus', fromValue: 'UNPAID', toValue: 'PAID', actorId: userId, note: 'Đổi điểm toàn phần, tổng thanh toán 0 đồng' } });
      }
      if (voucherId) {
        await tx.voucherUsage.create({
          data: { voucherId, userId, orderId: order.id },
        });
      }
      await tx.orderStatusLog.create({
        data: {
          orderId: order.id,
          field: 'status',
          fromValue: '',
          toValue: order.status,
          actorId: userId,
          note: 'Tạo đơn',
        },
      });

      for (const item of cartItems) {
        const deleted = await tx.cartItem.deleteMany({
          where: { id: item.id, cart: { userId }, quantity: item.quantity },
        });
        if (deleted.count !== 1) {
          throw new ConflictException({ code: 'CONFIRM_REQUIRED', preview });
        }
      }
      return order;
    });
  }
}
