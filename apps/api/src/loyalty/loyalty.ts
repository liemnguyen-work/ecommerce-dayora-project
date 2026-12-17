import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';

export const EARN_SPEND = 100_000;
export const POINT_VALUE = 1_000;

/** Kiểm tra số điểm đổi theo số dư và tiền hàng sau voucher, không giảm phí giao. */
export function pointDiscount(points: number, balance: number, merchandise: number) {
  if (!Number.isSafeInteger(points) || points < 0 || points > 2_000_000) {
    throw new BadRequestException('Số điểm sử dụng phải là số nguyên không âm.');
  }
  if (points > balance) throw new ConflictException('Số dư điểm không đủ. Vui lòng tải lại.');
  const discount = points * POINT_VALUE;
  if (discount > merchandise) throw new BadRequestException('Điểm đổi không được vượt tiền hàng sau giảm giá.');
  return discount;
}

type PointOrder = { id: string; userId: string; pointsUsed?: number; loyaltyEligible?: boolean; subtotal: number; discount: number; pointsDiscount?: number; paymentStatus: string };

/** Trừ điểm bằng cập nhật có điều kiện trong giao dịch tạo đơn, chống hai đơn dùng cùng số dư. */
export async function redeemPoints(tx: Prisma.TransactionClient, userId: string, orderId: string, points: number) {
  if (!points) return;
  const changed = await tx.user.updateMany({ where: { id: userId, loyaltyPoints: { gte: points } }, data: { loyaltyPoints: { decrement: points } } });
  if (changed.count !== 1) throw new ConflictException('Số dư điểm đã thay đổi. Vui lòng kiểm tra lại đơn.');
  await tx.loyaltyEntry.create({ data: { userId, orderId, kind: 'REDEEM', points: -points } });
}

/** Hoàn điểm một lần khi đơn bị hủy hoặc hết hạn, cùng giao dịch hoàn tồn/voucher. */
export async function refundPoints(tx: Prisma.TransactionClient, order: Pick<PointOrder, 'id' | 'userId' | 'pointsUsed'>) {
  if (!order.pointsUsed) return;
  const entry = await tx.loyaltyEntry.createMany({ data: [{ userId: order.userId, orderId: order.id, kind: 'REFUND', points: order.pointsUsed }], skipDuplicates: true });
  if (entry.count === 1) await tx.user.update({ where: { id: order.userId }, data: { loyaltyPoints: { increment: order.pointsUsed } } });
}

/** Chỉ đơn mới đã trả tiền và vừa giao thành công được tích điểm trên tiền hàng thực trả. */
export async function earnPoints(tx: Prisma.TransactionClient, order: PointOrder) {
  if (!order.loyaltyEligible || order.paymentStatus !== 'PAID') return;
  const points = Math.floor((order.subtotal - order.discount - (order.pointsDiscount ?? 0)) / EARN_SPEND);
  if (points <= 0) return;
  const entry = await tx.loyaltyEntry.createMany({ data: [{ userId: order.userId, orderId: order.id, kind: 'EARN', points }], skipDuplicates: true });
  if (entry.count === 1) await tx.user.update({ where: { id: order.userId }, data: { loyaltyPoints: { increment: points } } });
}
