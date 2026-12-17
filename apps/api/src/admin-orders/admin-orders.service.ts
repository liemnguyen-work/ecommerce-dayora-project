import { earnPoints, refundPoints } from '../loyalty/loyalty.js';
/**
 * Quản trị đơn với bộ lọc và quy tắc chuyển trạng thái đơn, thanh toán, giao hàng.
 */

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  OrdersQueryDto,
  UpdateStatusDto,
} from './admin-orders.dto.js';
const ALLOWED_SHIPPING_TRANSITIONS: Record<string, string[]> = {
  NOT_SHIPPED: ['PREPARING'],
  PREPARING: ['SHIPPING'],
  SHIPPING: ['DELIVERED', 'RETURNED'],
  DELIVERED: [],
  RETURNED: [],
};

type D08Order = {
  id: string;
  status: string;
  paymentStatus: string;
  shippingStatus: string;
};

/**
 * Xác định bước chuyển tiếp theo được phép từ trạng thái đơn, thanh toán và giao hàng hiện tại.
 */
function getAllowedTransitions(
  order: D08Order,
  field: 'status' | 'shippingStatus',
): string[] {
  if (field === 'status') {
    if (order.status === 'PENDING_PAYMENT') {
      return order.paymentStatus === 'PAID'
        ? ['CONFIRMED', 'CANCELLED']
        : ['CANCELLED'];
    }

    if (order.status === 'CONFIRMED') {
      if (
        order.shippingStatus === 'NOT_SHIPPED' ||
        order.shippingStatus === 'PREPARING'
      ) {
        return ['CANCELLED'];
      }

      return [];
    }

    return [];
  }

  if (order.status !== 'CONFIRMED') {
    return [];
  }

  return ALLOWED_SHIPPING_TRANSITIONS[order.shippingStatus] ?? [];
}

/**
 * Kiểm tra ngày lọc, xử lý ngày theo múi giờ Việt Nam và phân biệt ngày trọn vẹn với mốc có giờ.
 */
function parseOrderFilterDate(value: string): {
  date: Date;
  dateOnly: boolean;
} {
  const datePattern =
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

  if (
    typeof value !== 'string' ||
    !datePattern.test(value)
  ) {
    throw new BadRequestException(
      'Ngày lọc đơn hàng không hợp lệ',
    );
  }

  const calendarDate = value.slice(0, 10);
  const calendarCheck = new Date(
    `${calendarDate}T00:00:00.000Z`,
  );

  if (
    !Number.isFinite(calendarCheck.getTime()) ||
    calendarCheck.toISOString().slice(0, 10) !== calendarDate
  ) {
    throw new BadRequestException(
      'Ngày lọc đơn hàng không hợp lệ',
    );
  }

  const dateOnly = value.length === 10;

  const date = new Date(
    dateOnly
      ? `${value}T00:00:00.000+07:00`
      : value,
  );

  if (!Number.isFinite(date.getTime())) {
    throw new BadRequestException(
      'Ngày lọc đơn hàng không hợp lệ',
    );
  }

  return { date, dateOnly };
}

/**
 * Tạo khoảng thời gian lọc với cận cuối phù hợp để ngày kết thúc bao gồm đủ ngày khi người dùng
 * chỉ nhập ngày.
 */
function buildOrderDateFilter(query: OrdersQueryDto) {
  const from = query.from !== undefined
    ? parseOrderFilterDate(query.from)
    : undefined;

  const to = query.to !== undefined
    ? parseOrderFilterDate(query.to)
    : undefined;

  const upperBound = to
    ? new Date(
        to.date.getTime() +
        (to.dateOnly ? 24 * 60 * 60 * 1000 : 0),
      )
    : undefined;

  if (
    from &&
    to &&
    upperBound &&
    (
      to.dateOnly
        ? from.date >= upperBound
        : from.date > upperBound
    )
  ) {
    throw new BadRequestException(
      'Khoảng ngày lọc đơn hàng không hợp lệ',
    );
  }

  return {
    ...(from ? { gte: from.date } : {}),
    ...(to && upperBound
      ? to.dateOnly
        ? { lt: upperBound }
        : { lte: upperBound }
      : {}),
  };
}
@Injectable()
export class AdminOrdersService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly prisma: PrismaService) {}
/**
 * Kết hợp bộ lọc, tìm kiếm và phân trang đơn cho quản trị viên.
 */
async list(query: OrdersQueryDto = {}) {
   const page = query.page ?? 1;
  const skip = (page - 1) * 10;

  const createdAt = buildOrderDateFilter(query);

  const where = {
    ...(Object.keys(createdAt).length > 0
      ? { createdAt }
      : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.paymentStatus
      ? { paymentStatus: query.paymentStatus }
      : {}),
    ...(query.shippingStatus
      ? { shippingStatus: query.shippingStatus }
      : {}),
    ...(query.q?.trim()
      ? {
          OR: [
            {
              code: {
                contains: query.q.trim(),
                mode: 'insensitive' as const,
              },
            },
            {
              recipientName: {
                contains: query.q.trim(),
                mode: 'insensitive' as const,
              },
            },
            {
              user: {
                is: {
                  email: {
                    contains: query.q.trim(),
                    mode: 'insensitive' as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

const [items, total] = await Promise.all([
  this.prisma.order.findMany({
    where,
    skip,
    take: 10,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          email: true,
        },
      },
    },
  }),
  this.prisma.order.count({ where }),
]);
  return {
    items,
    total,
    page,
    pageSize: 10,
    totalPages: Math.ceil(total / 10),
  };
}

/**
 * Lấy chi tiết đơn, các dòng hàng và thông tin cần đối chiếu khi xử lý đơn.
 */
async detail(id: string) {
  const order = await this.prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusLogs: {
        orderBy: { createdAt: 'desc' },
      },
      payments: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!order) {
    throw new NotFoundException('Không tìm thấy đơn hàng');
  }

  return order;
}
/**
 * Kiểm tra trạng thái kỳ vọng và bước chuyển hợp lệ, cập nhật đơn cùng nhật ký và tài nguyên liên
 * quan trong giao dịch.
 */
async update(
  id: string,
  dto: UpdateStatusDto,
  actorId: string,
) {
  return this.prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    const allowed = getAllowedTransitions(order, dto.field);

    if (!allowed.includes(dto.to)) {
      throw new UnprocessableEntityException({
        message: 'Chuyển trạng thái không hợp lệ',
        allowed,
      });
    }

    const isCancel =
      dto.field === 'status' && dto.to === 'CANCELLED';

    if (isCancel && !['UNPAID', 'PAID'].includes(order.paymentStatus)) {
      throw new UnprocessableEntityException({
        message: 'Trạng thái thanh toán không hỗ trợ hủy đơn',
        allowed: allowed.filter((value) => value !== 'CANCELLED'),
      });
    }

    const currentValue = order[dto.field];

    const isDelivered =
      dto.field === 'shippingStatus' &&
      dto.to === 'DELIVERED';

    const updated = await tx.order.updateMany({
      where: {
        id,
        status: order.status,
        paymentStatus: order.paymentStatus,
        shippingStatus: order.shippingStatus,
      },
      data:
        dto.field === 'status'
          ? {
              status: dto.to as typeof order.status,
            }
          : {
              shippingStatus: dto.to as typeof order.shippingStatus,
              ...(isDelivered
                ? { status: 'COMPLETED' as const }
                : {}),
            },
    });
    if (updated.count !== 1) {
      throw new ConflictException(
        'Đơn hàng đã được cập nhật bởi yêu cầu khác',
      );
    }

    if (isCancel) {
      await refundPoints(tx, order);
      for (const item of order.items) {
        if (order.paymentStatus === 'PAID') {
          await tx.sku.update({
            where: { id: item.skuId },
            data: {
              stock: {
                increment: item.quantity,
              },
            },
          });
        } else if (
          order.paymentStatus === 'UNPAID' &&
          order.status === 'PENDING_PAYMENT'
        ) {
          const released = await tx.sku.updateMany({
            where: {
              id: item.skuId,
              reserved: {
                gte: item.quantity,
              },
            },
            data: {
              reserved: {
                decrement: item.quantity,
              },
            },
          });

          if (released.count !== 1) {
            throw new ConflictException(
              'Không thể giải phóng tồn giữ chỗ',
            );
          }
        } else {
          throw new UnprocessableEntityException({
            message: 'Không thể hủy đơn ở trạng thái hiện tại',
            allowed: [],
          });
        }
      }
      await tx.voucherUsage.deleteMany({
        where: { orderId: id },
      });
    }

    const note =
      [
        dto.note,
        isCancel && order.paymentStatus === 'PAID'
          ? 'Cần hoàn tiền thủ công'
          : null,
      ]
        .filter(Boolean)
        .join(' | ') || null;

    await tx.orderStatusLog.create({
      data: {
        orderId: id,
        field: dto.field,
        fromValue: currentValue,
        toValue: dto.to,
        actorId,
        note,
      },
    });

    if (isDelivered) {
      await earnPoints(tx, order);
      await tx.orderStatusLog.create({
        data: {
          orderId: id,
          field: 'status',
          fromValue: order.status,
          toValue: 'COMPLETED',
          actorId,
          note,
        },
      });
    }
    return {
      ...order,
      [dto.field]: dto.to,
      ...(isDelivered ? { status: 'COMPLETED' } : {}),
    };
  });
}
}

