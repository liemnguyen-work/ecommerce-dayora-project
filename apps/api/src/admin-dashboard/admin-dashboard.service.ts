/**
 * Tổng hợp chỉ số và chuỗi thống kê của trang tổng quan quản trị.
 */

import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';

const day = 86_400_000;
const offset = 7 * 3_600_000;

/**
 * Đọc mốc thời gian thống kê và từ chối chuỗi ngày không hợp lệ.
 */
function parseDate(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException('Ngày không hợp lệ');
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException('Ngày không hợp lệ');
  }
  return date.getTime();
}

@Injectable()
export class AdminDashboardService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Tổng hợp doanh thu, đơn, khách hàng và sản phẩm theo các điều kiện thời gian và trạng thái
   * nghiệp vụ.
   */
  async dashboard(query: DashboardQueryDto) {
    const today = new Date(Date.now() + offset)
      .toISOString()
      .slice(0, 10);

    const end = parseDate(query.to ?? today);

    const start = query.from !== undefined
      ? parseDate(query.from)
      : end - 29 * day;

    if (start > end) {
      throw new BadRequestException('Khoảng ngày không hợp lệ');
    }
    const createdAt = {
      gte: new Date(start - offset),
      lt: new Date(end + day - offset),
    };

    const [orders, totalUsers, newUsers, pendingShipping] =
      await Promise.all([
        this.prisma.order.findMany({
          where: { createdAt },
          include: {
            items: {
              include: {
                sku: {
                  include: { product: true },
                },
              },
            },
          },
        }),
       this.prisma.user.count({
  where: {
    role: 'CUSTOMER',
  },
}),
this.prisma.user.count({
  where: {
    role: 'CUSTOMER',
    createdAt,
  },
}),
        this.prisma.order.count({
          where: {
            status: 'CONFIRMED',
            shippingStatus: {
              in: ['NOT_SHIPPED', 'PREPARING'],
            },
          },
        }),
      ]);

    const paidOrders = orders.filter(
      (order) =>
        order.paymentStatus === 'PAID' &&
        order.status !== 'CANCELLED',
    );
    const revenue = paidOrders.reduce(
      (sum, order) => sum + order.total,
      0,
    );

    const byStatus: Record<string, number> = {};

    for (const order of orders) {
      byStatus[order.status] = (byStatus[order.status] ?? 0) + 1;
    }
    const productMap = new Map<
      string,
      {
        productId: string;
        name: string;
        quantity: number;
      }
    >();

    for (const order of paidOrders) {
      for (const item of order.items) {
        const productId = item.sku.productId;
        const existing = productMap.get(productId);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          productMap.set(productId, {
            productId,
            name: item.sku.product.name,
            quantity: item.quantity,
          });
        }
      }
    }

    const topProducts = [...productMap.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
    const dailyMap = new Map<
      string,
      {
        date: string;
        revenue: number;
        orders: number;
      }
    >();

    for (let time = start; time <= end; time += day) {
      const date = new Date(time).toISOString().slice(0, 10);

      dailyMap.set(date, {
        date,
        revenue: 0,
        orders: 0,
      });
    }
    for (const order of orders) {
      const date = new Date(order.createdAt.getTime() + offset)
        .toISOString()
        .slice(0, 10);

      const entry = dailyMap.get(date);

      if (!entry) continue;

      entry.orders += 1;

      if (
        order.paymentStatus === 'PAID' &&
        order.status !== 'CANCELLED'
      ) {
        entry.revenue += order.total;
      }
    }
    const revenueByDay = [...dailyMap.values()];
    return {
      revenue,
      orders: {
        total: orders.length,
        byStatus,
      },
      users: {
        total: totalUsers,
        new: newUsers,
      },
      pendingShipping,
      topProducts,
      revenueByDay,
    };
  }
}
