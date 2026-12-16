/**
 * Tạo thông tin QR SePay cho đơn thuộc người dùng và còn thời hạn thanh toán.
 */

import { ConflictException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SepayQrService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Khóa đơn, kiểm tra chủ sở hữu/trạng thái/thời hạn rồi tạo bản ghi thanh toán chờ và QR đúng số
   * tiền, mã đơn.
   */
  async create(userId: string, orderId: string) {
    const accountNumber = process.env.SEPAY_ACCOUNT_NUMBER;
    const accountName = process.env.SEPAY_ACCOUNT_NAME;
    const bank = process.env.SEPAY_BANK;
    if (!accountNumber || !accountName || !bank) throw new ServiceUnavailableException('Chưa cấu hình SePay');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} AND "userId" = ${userId} FOR UPDATE`;
      const order = await tx.order.findFirst({ where: { id: orderId, userId } });
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
      if (order.status !== 'PENDING_PAYMENT' || order.paymentStatus !== 'UNPAID' || !order.reserveExpiresAt || order.reserveExpiresAt <= new Date()) {
        throw new ConflictException('Đơn hàng không thể thanh toán');
      }
      if (!Number.isSafeInteger(order.total) || order.total <= 0) throw new ConflictException('Số tiền thanh toán không hợp lệ');
      const existing = await tx.payment.findFirst({ where: { orderId, provider: 'SEPAY', status: 'UNPAID', txnNo: null } });
      if (!existing) await tx.payment.create({ data: { orderId, provider: 'SEPAY', status: 'UNPAID', amount: order.total, referenceCode: randomUUID() } });
      const query = new URLSearchParams({ acc: accountNumber, bank, amount: String(order.total), des: order.code });
      return { qrUrl: `https://qr.sepay.vn/img?${query}`, accountNumber, accountName, bank, amount: order.total, content: order.code, expiresAt: order.reserveExpiresAt };
    });
  }
}
