/**
 * Giỏ hàng theo người dùng, kiểm tra SKU, tồn kho và thông tin bộ đồ dùng.
 */

import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { BuildKitDto } from '../kit/kit.dto.js';

type AddCartDto = {
  items: Array<{ skuId: string; quantity: number }>;
  kitId?: string;
  ruleSetVersion?: number;
  kitSnapshot?: BuildKitDto;
  onlyIfProductAbsent?: boolean;
  aiInteractionId?: string;
};

type CartWarning = {
  skuId: string;
  type: 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK';
};

@Injectable()
export class CartService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly prisma: PrismaService) {}
  /**
   * Đọc giỏ thuộc người dùng hiện tại, tính giá từ database và trả cảnh báo khi SKU hoặc tồn thay
   * đổi.
   */
  async get(userId: string) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include: {
        items: {
          include: {
            sku: {
              include: {
                product: true,
              },
            },
          },
        },
      },
    });

    const items = cart.items.map((item) => {
      const availableStock = Math.max(
        0,
        item.sku.stock - item.sku.reserved,
      );

      const effectivePrice =
        item.sku.salePrice ?? item.sku.price;

      const inStock =
        availableStock > 0 &&
        item.sku.status === 'ACTIVE' &&
        item.sku.product.status === 'ACTIVE';

      const lineTotal = effectivePrice * item.quantity;

      return {
        ...item,
        sku: {
          ...item.sku,
          availableStock,
          effectivePrice,
          inStock,
        },
        lineTotal,
      };
    });
    const quantityBySku = new Map<string, number>();

    for (const item of items) {
      quantityBySku.set(
        item.skuId,
        (quantityBySku.get(item.skuId) ?? 0) + item.quantity,
      );
    }

    const warnings: CartWarning[] = [];
    const checkedSkus = new Set<string>();

    for (const item of items) {
      if (checkedSkus.has(item.skuId)) {
        continue;
      }

      checkedSkus.add(item.skuId);

      if (!item.sku.inStock) {
        warnings.push({
          skuId: item.skuId,
          type: 'OUT_OF_STOCK',
        });
        continue;
      }

      const totalQuantity =
        quantityBySku.get(item.skuId) ?? 0;

      if (totalQuantity > item.sku.availableStock) {
        warnings.push({
          skuId: item.skuId,
          type: 'INSUFFICIENT_STOCK',
        });
      }
    }

    const subtotal = items.reduce(
      (sum, item) => sum + item.lineTotal,
      0,
    );

    return {
      items,
      subtotal,
      warnings,
    };
  }
/**
 * Thêm các dòng vào giỏ trong giao dịch, kiểm tra SKU, lượng mua và dữ liệu bộ thay vì tin giá từ
 * client.
 */
async add(userId: string, dto: AddCartDto, guestSessionId?: string) {
  if (!dto.items?.length) {
    throw new BadRequestException('Danh sách sản phẩm trống');
  }

  if (dto.kitId === 'SINGLE' && dto.ruleSetVersion !== undefined) {
    throw new BadRequestException('A kit cannot use the single-item group');
  }
  if (dto.kitSnapshot && dto.ruleSetVersion === undefined) {
    throw new BadRequestException('Kit snapshot requires a rule version');
  }
  const kitGroupId = dto.kitId ?? (dto.ruleSetVersion !== undefined ? randomUUID() : 'SINGLE');

  try {
  await this.prisma.$transaction(async (tx) => {
    // Không cho gắn lượt tư vấn của tài khoản/phiên khác hoặc lượt AI thất bại.
    const aiSourceKey = dto.aiInteractionId ?? '';
    if (dto.aiInteractionId) {
      const source = await tx.aiInteraction.findFirst({ where: {
        id: dto.aiInteractionId, status: 'SUCCESS',
        OR: [{ userId }, ...(guestSessionId ? [{ userId: null, guestSessionId }] : [])],
      }, select: { id: true } });
      if (!source) throw new BadRequestException('Lượt tư vấn AI không hợp lệ hoặc không thuộc phiên của bạn. Hãy hỏi AI lại hoặc tạo bộ mới.');
    }
    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    if (dto.ruleSetVersion !== undefined) {
      const ruleSet = await tx.ruleSet.findFirst({
        where: { version: dto.ruleSetVersion },
      });

      if (!ruleSet) {
        throw new BadRequestException(
          'Không tìm thấy phiên bản quy tắc',
        );
      }
    }

    if (dto.kitId && dto.kitId !== 'SINGLE') {
      const existingGroup = await tx.cartItem.findFirst({
        where: { cartId: cart.id, kitGroupId },
      });
      if (existingGroup && JSON.stringify(existingGroup.kitSnapshot ?? null) !== JSON.stringify(dto.kitSnapshot ?? null)) {
        throw new BadRequestException('Kit group snapshot does not match');
      }
      if (existingGroup && (existingGroup.ruleSetVersion ?? null) !== (dto.ruleSetVersion ?? null)) {
        throw new BadRequestException('Kit group rule version does not match');
      }
    }

    for (const entry of dto.items) {
      if (
        !entry.skuId ||
        !Number.isInteger(entry.quantity) ||
        entry.quantity < 1 ||
        entry.quantity > 99
      ) {
        throw new BadRequestException(
          'Số lượng sản phẩm không hợp lệ',
        );
      }

      const sku = await tx.sku.findUnique({
        where: { id: entry.skuId },
        include: { product: true },
      });

      if (
        !sku ||
        sku.status !== 'ACTIVE' ||
        sku.product.status !== 'ACTIVE'
      ) {
        throw new BadRequestException(
          'Sản phẩm không còn được bán',
        );
      }

      if (dto.onlyIfProductAbsent && await tx.cartItem.findFirst({
        where: { cartId: cart.id, sku: { productId: sku.productId } },
      })) {
        throw new ConflictException('Sản phẩm đã có trong giỏ. Không tăng số lượng tự động.');
      }

      const existingItems = await tx.cartItem.findMany({
        where: {
          cartId: cart.id,
          skuId: entry.skuId,
        },
      });

      const sameGroup = existingItems.find(
        (item) => item.kitGroupId === kitGroupId && (item.aiSourceKey ?? '') === aiSourceKey,
      );

      const newLineQuantity =
        (sameGroup?.quantity ?? 0) + entry.quantity;

      if (newLineQuantity > 99) {
        throw new BadRequestException(
          'Mỗi dòng giỏ hàng tối đa 99 sản phẩm',
        );
      }

      const currentTotal = existingItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );

      const availableStock = Math.max(
        0,
        sku.stock - sku.reserved,
      );

      if (currentTotal + entry.quantity > availableStock) {
        throw new BadRequestException(
          'Số lượng vượt quá tồn kho khả dụng',
        );
      }
      if (sameGroup) {
        await tx.cartItem.update({
          where: { id: sameGroup.id },
          data: { quantity: newLineQuantity },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            skuId: entry.skuId,
            kitGroupId,
            ...(dto.aiInteractionId ? { aiInteractionId: dto.aiInteractionId, aiSourceKey } : {}),
            ruleSetVersion: dto.ruleSetVersion ?? null,
            ...(dto.kitSnapshot ? { kitSnapshot: JSON.parse(JSON.stringify(dto.kitSnapshot)) as object } : {}),
            quantity: entry.quantity,
          },
        });
      }
    }
    // Chỉ đánh dấu sau khi mọi dòng hợp lệ, cùng transaction để lỗi thêm giỏ không tạo chuyển đổi giả.
    if (dto.aiInteractionId) await tx.aiInteraction.updateMany({
      where: { id: dto.aiInteractionId, cartAddedAt: null }, data: { cartAddedAt: new Date() },
    });
  }, dto.onlyIfProductAbsent ? { isolationLevel: 'Serializable' } : undefined);
  } catch (error: unknown) {
    if (dto.onlyIfProductAbsent && typeof error === 'object' && error !== null && 'code' in error && (error.code === 'P2034' || error.code === 'P2002')) {
      throw new ConflictException('Giỏ hàng vừa thay đổi. Vui lòng tải lại trước khi thêm món.');
    }
    throw error;
  }

  return this.get(userId);
}

  /**
   * Kiểm tra quyền sở hữu dòng giỏ và tổng lượng cùng SKU trước khi cập nhật số lượng.
   */
  async update(userId: string, id: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new BadRequestException('Số lượng phải từ 1 đến 99');
    }

    const item = await this.prisma.cartItem.findFirst({
      where: {
        id,
        cart: { userId },
      },
      include: {
        sku: {
          include: { product: true },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Không tìm thấy mục giỏ hàng');
    }

    const sku = item.sku;

    if (
      sku.status !== 'ACTIVE' ||
      sku.product.status !== 'ACTIVE'
    ) {
      throw new BadRequestException('Sản phẩm không còn được bán');
    }

    const otherItems = await this.prisma.cartItem.findMany({
      where: {
        cartId: item.cartId,
        skuId: item.skuId,
      },
    });

    const otherQuantity = otherItems.reduce(
      (sum, row) => sum + (row.id === item.id ? 0 : row.quantity),
      0,
    );

    const availableStock = Math.max(0, sku.stock - sku.reserved);

    if (otherQuantity + quantity > availableStock) {
      throw new BadRequestException(
        'Số lượng vượt quá tồn kho khả dụng',
      );
    }

    await this.prisma.cartItem.update({
      where: {
        id: item.id,
      },
      data: { quantity },
    });

    return this.get(userId);
  }

  /**
   * Chỉ xóa dòng giỏ thuộc người dùng đã xác thực, giữ dữ liệu giỏ của tài khoản khác.
   */
  async remove(userId: string, id: string) {
    const result = await this.prisma.cartItem.deleteMany({
      where: {
        id,
        cart: { userId },
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Không tìm thấy mục giỏ hàng');
    }

    return this.get(userId);
  }

  /**
   * Xóa các dòng của giỏ thuộc người dùng hiện tại để trả lại trạng thái giỏ rỗng.
   */
  async clear(userId: string) {
    await this.prisma.cartItem.deleteMany({
      where: {
        cart: { userId },
      },
    });

    return this.get(userId);
  }
}
